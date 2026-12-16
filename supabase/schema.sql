


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name',
             new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_admin"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    );
$$;


ALTER FUNCTION "public"."is_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_approved_staff"("target_hospital_id" integer) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.hospital_staff hs
        JOIN public.profiles p
            ON p.id = hs.user_id
        WHERE hs.user_id = auth.uid()
        AND hs.hospital_id = target_hospital_id
        AND hs.approval_status = 'approved'
        AND p.role = 'hospital_staff'
    );
$$;


ALTER FUNCTION "public"."is_approved_staff"("target_hospital_id" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_bed_update"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
    IF NEW.available_dengue_beds
        IS DISTINCT FROM OLD.available_dengue_beds

    OR NEW.available_icu_beds
        IS DISTINCT FROM OLD.available_icu_beds

    OR NEW.total_dengue_beds
        IS DISTINCT FROM OLD.total_dengue_beds

    OR NEW.total_icu_beds
        IS DISTINCT FROM OLD.total_icu_beds

    THEN
        NEW.beds_updated_at := NOW();

        INSERT INTO public.bed_availability_logs (
            hospital_id,
            total_dengue_beds,
            available_dengue_beds,
            total_icu_beds,
            available_icu_beds,
            updated_by
        )
        VALUES (
            NEW.id,
            NEW.total_dengue_beds,
            NEW.available_dengue_beds,
            NEW.total_icu_beds,
            NEW.available_icu_beds,
            auth.uid()
        );
    END IF;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."log_bed_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rls_auto_enable"() RETURNS "event_trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog'
    AS $$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


ALTER FUNCTION "public"."rls_auto_enable"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."agent_action_plans" (
    "id" bigint NOT NULL,
    "simulation_id" bigint,
    "district_id" integer NOT NULL,
    "title" "text" NOT NULL,
    "summary" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "reviewed_by" "uuid",
    "reviewed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "agent_action_plans_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'partially_approved'::"text", 'rejected'::"text", 'completed'::"text"])))
);


ALTER TABLE "public"."agent_action_plans" OWNER TO "postgres";


ALTER TABLE "public"."agent_action_plans" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."agent_action_plans_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."agent_actions" (
    "id" bigint NOT NULL,
    "plan_id" bigint NOT NULL,
    "agent_name" "text" NOT NULL,
    "action_type" "text" NOT NULL,
    "district_id" integer,
    "prediction_id" bigint,
    "hospital_id" integer,
    "source_stock_id" bigint,
    "destination_stock_id" bigint,
    "transfer_quantity" integer,
    "description" "text" NOT NULL,
    "reasoning" "text",
    "priority" "text" DEFAULT 'medium'::"text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "admin_comment" "text",
    "reviewed_by" "uuid",
    "reviewed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "agent_actions_action_type_check" CHECK (("action_type" = ANY (ARRAY['risk_update'::"text", 'hospital_allocation'::"text", 'medicine_transfer'::"text", 'shortage_warning'::"text", 'alert'::"text"]))),
    CONSTRAINT "agent_actions_agent_name_check" CHECK (("agent_name" = ANY (ARRAY['risk_agent'::"text", 'hospital_agent'::"text", 'supply_agent'::"text", 'coordinator_agent'::"text"]))),
    CONSTRAINT "agent_actions_priority_check" CHECK (("priority" = ANY (ARRAY['low'::"text", 'medium'::"text", 'high'::"text", 'critical'::"text"]))),
    CONSTRAINT "agent_actions_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text", 'overridden'::"text", 'executed'::"text"]))),
    CONSTRAINT "agent_actions_transfer_quantity_check" CHECK (("transfer_quantity" > 0))
);


ALTER TABLE "public"."agent_actions" OWNER TO "postgres";


ALTER TABLE "public"."agent_actions" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."agent_actions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."agent_logs" (
    "id" bigint NOT NULL,
    "plan_id" bigint,
    "action_id" bigint,
    "district_id" integer,
    "agent_name" "text" NOT NULL,
    "event_type" "text" NOT NULL,
    "message" "text" NOT NULL,
    "log_level" "text" DEFAULT 'info'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "agent_logs_agent_name_check" CHECK (("agent_name" = ANY (ARRAY['risk_agent'::"text", 'hospital_agent'::"text", 'supply_agent'::"text", 'coordinator_agent'::"text"]))),
    CONSTRAINT "agent_logs_log_level_check" CHECK (("log_level" = ANY (ARRAY['info'::"text", 'warning'::"text", 'error'::"text", 'success'::"text"])))
);


ALTER TABLE "public"."agent_logs" OWNER TO "postgres";


ALTER TABLE "public"."agent_logs" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."agent_logs_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."districts" (
    "id" integer NOT NULL,
    "division_id" integer NOT NULL,
    "name" "text" NOT NULL,
    "name_bn" "text",
    "latitude" double precision,
    "longitude" double precision,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "slug" "text",
    "cases_7d" integer,
    "cases_prev_7d" integer,
    "rainfall_7d_mm" numeric(8,2),
    "total_dengue_beds" integer,
    "available_dengue_beds" integer,
    "statistics_as_of" "date",
    CONSTRAINT "districts_available_dengue_beds_check" CHECK (("available_dengue_beds" >= 0)),
    CONSTRAINT "districts_cases_7d_check" CHECK (("cases_7d" >= 0)),
    CONSTRAINT "districts_cases_prev_7d_check" CHECK (("cases_prev_7d" >= 0)),
    CONSTRAINT "districts_latitude_check" CHECK ((("latitude" >= ('-90'::integer)::double precision) AND ("latitude" <= (90)::double precision))),
    CONSTRAINT "districts_longitude_check" CHECK ((("longitude" >= ('-180'::integer)::double precision) AND ("longitude" <= (180)::double precision))),
    CONSTRAINT "districts_rainfall_7d_mm_check" CHECK (("rainfall_7d_mm" >= (0)::numeric)),
    CONSTRAINT "districts_total_dengue_beds_check" CHECK (("total_dengue_beds" >= 0)),
    CONSTRAINT "valid_district_beds" CHECK (("available_dengue_beds" <= "total_dengue_beds"))
);


ALTER TABLE "public"."districts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."emergency_contacts" (
    "id" integer NOT NULL,
    "district_id" integer,
    "name" "text" NOT NULL,
    "phone" "text" NOT NULL,
    "contact_type" "text" NOT NULL,
    "address" "text",
    "is_national" boolean DEFAULT false NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "source_id" "text",
    "provider_type" "text",
    "available_24h" boolean,
    CONSTRAINT "emergency_contacts_check" CHECK (((("is_national" = true) AND ("district_id" IS NULL)) OR (("is_national" = false) AND ("district_id" IS NOT NULL)))),
    CONSTRAINT "emergency_contacts_contact_type_check" CHECK (("contact_type" = ANY (ARRAY['ambulance'::"text", 'helpline'::"text", 'emergency'::"text"]))),
    CONSTRAINT "emergency_contacts_provider_type_check" CHECK (("provider_type" = ANY (ARRAY['government'::"text", 'private'::"text", 'other'::"text"])))
);


ALTER TABLE "public"."emergency_contacts" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."app_ambulances" WITH ("security_invoker"='true') AS
 SELECT "e"."source_id" AS "id",
    "e"."name",
    "d"."slug" AS "district",
    "e"."phone",
    "initcap"("e"."provider_type") AS "kind",
    "e"."available_24h" AS "available24h"
   FROM ("public"."emergency_contacts" "e"
     JOIN "public"."districts" "d" ON (("e"."district_id" = "d"."id")))
  WHERE (("e"."contact_type" = 'ambulance'::"text") AND ("e"."is_active" = true) AND ("e"."source_id" IS NOT NULL) AND ("d"."slug" IS NOT NULL));


ALTER VIEW "public"."app_ambulances" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."divisions" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "name_bn" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."divisions" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."app_districts" WITH ("security_invoker"='true') AS
 SELECT "d"."slug" AS "id",
    "d"."name",
    "v"."name" AS "division",
    "d"."latitude" AS "lat",
    "d"."longitude" AS "lng",
    "d"."cases_7d" AS "cases7d",
    "d"."cases_prev_7d" AS "casesPrev7d",
    "d"."rainfall_7d_mm" AS "rainfall7dMm",
    "d"."total_dengue_beds" AS "dengueBeds",
    "d"."available_dengue_beds" AS "freeBeds"
   FROM ("public"."districts" "d"
     JOIN "public"."divisions" "v" ON (("d"."division_id" = "v"."id")))
  WHERE ("d"."slug" IS NOT NULL);


ALTER VIEW "public"."app_districts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."hospitals" (
    "id" integer NOT NULL,
    "district_id" integer NOT NULL,
    "name" "text" NOT NULL,
    "hospital_type" "text",
    "address" "text",
    "phone" "text",
    "latitude" double precision,
    "longitude" double precision,
    "total_dengue_beds" integer,
    "available_dengue_beds" integer,
    "total_icu_beds" integer,
    "available_icu_beds" integer,
    "is_active" boolean DEFAULT true NOT NULL,
    "beds_updated_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "source_id" "text",
    CONSTRAINT "hospitals_available_dengue_beds_check" CHECK (("available_dengue_beds" >= 0)),
    CONSTRAINT "hospitals_available_icu_beds_check" CHECK (("available_icu_beds" >= 0)),
    CONSTRAINT "hospitals_hospital_type_check" CHECK (("hospital_type" = ANY (ARRAY['government'::"text", 'private'::"text", 'other'::"text"]))),
    CONSTRAINT "hospitals_latitude_check" CHECK ((("latitude" >= ('-90'::integer)::double precision) AND ("latitude" <= (90)::double precision))),
    CONSTRAINT "hospitals_longitude_check" CHECK ((("longitude" >= ('-180'::integer)::double precision) AND ("longitude" <= (180)::double precision))),
    CONSTRAINT "hospitals_total_dengue_beds_check" CHECK (("total_dengue_beds" >= 0)),
    CONSTRAINT "hospitals_total_icu_beds_check" CHECK (("total_icu_beds" >= 0)),
    CONSTRAINT "valid_dengue_beds" CHECK (("available_dengue_beds" <= "total_dengue_beds")),
    CONSTRAINT "valid_icu_beds" CHECK (("available_icu_beds" <= "total_icu_beds"))
);


ALTER TABLE "public"."hospitals" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."app_hospitals" WITH ("security_invoker"='true') AS
 SELECT "h"."source_id" AS "id",
    "h"."name",
    "d"."slug" AS "district",
    "h"."latitude" AS "lat",
    "h"."longitude" AS "lng",
    "h"."total_dengue_beds" AS "dengueBeds",
    "h"."available_dengue_beds" AS "freeBeds",
    "h"."total_icu_beds" AS "icuBeds",
    "h"."available_icu_beds" AS "icuFree",
    "h"."phone",
    "initcap"("h"."hospital_type") AS "type"
   FROM ("public"."hospitals" "h"
     JOIN "public"."districts" "d" ON (("h"."district_id" = "d"."id")))
  WHERE (("h"."is_active" = true) AND ("h"."source_id" IS NOT NULL) AND ("d"."slug" IS NOT NULL));


ALTER VIEW "public"."app_hospitals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."medicine_stock" (
    "id" bigint NOT NULL,
    "medicine_id" integer NOT NULL,
    "hospital_id" integer,
    "pharmacy_id" integer,
    "quantity" integer,
    "minimum_stock" integer DEFAULT 10 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "medicine_stock_check" CHECK (((("hospital_id" IS NOT NULL) AND ("pharmacy_id" IS NULL)) OR (("hospital_id" IS NULL) AND ("pharmacy_id" IS NOT NULL)))),
    CONSTRAINT "medicine_stock_minimum_stock_check" CHECK (("minimum_stock" >= 0)),
    CONSTRAINT "medicine_stock_quantity_check" CHECK (("quantity" >= 0))
);


ALTER TABLE "public"."medicine_stock" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."medicines" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "category" "text" NOT NULL,
    "unit" "text" NOT NULL,
    "description" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."medicines" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."pharmacies" (
    "id" integer NOT NULL,
    "district_id" integer NOT NULL,
    "name" "text" NOT NULL,
    "address" "text",
    "phone" "text",
    "latitude" double precision,
    "longitude" double precision,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "source_id" "text",
    "area" "text",
    "open_24h" boolean,
    CONSTRAINT "pharmacies_latitude_check" CHECK ((("latitude" >= ('-90'::integer)::double precision) AND ("latitude" <= (90)::double precision))),
    CONSTRAINT "pharmacies_longitude_check" CHECK ((("longitude" >= ('-180'::integer)::double precision) AND ("longitude" <= (180)::double precision)))
);


ALTER TABLE "public"."pharmacies" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."app_pharmacies" WITH ("security_invoker"='true') AS
 SELECT "p"."source_id" AS "id",
    "p"."name",
    "d"."slug" AS "district",
    "p"."area",
    "p"."latitude" AS "lat",
    "p"."longitude" AS "lng",
    "jsonb_build_object"('saline', "max"("s"."quantity") FILTER (WHERE ("m"."name" = 'IV Saline'::"text")), 'ors', "max"("s"."quantity") FILTER (WHERE ("m"."name" = 'ORS'::"text")), 'paracetamol', "max"("s"."quantity") FILTER (WHERE ("m"."name" = 'Paracetamol'::"text")), 'ns1Kit', "max"("s"."quantity") FILTER (WHERE ("m"."name" = 'NS1 Test Kit'::"text"))) AS "stock",
    "p"."open_24h" AS "open24h",
    "p"."phone"
   FROM ((("public"."pharmacies" "p"
     JOIN "public"."districts" "d" ON (("p"."district_id" = "d"."id")))
     LEFT JOIN "public"."medicine_stock" "s" ON (("s"."pharmacy_id" = "p"."id")))
     LEFT JOIN "public"."medicines" "m" ON (("s"."medicine_id" = "m"."id")))
  WHERE (("p"."is_active" = true) AND ("p"."source_id" IS NOT NULL) AND ("d"."slug" IS NOT NULL))
  GROUP BY "p"."id", "p"."source_id", "p"."name", "d"."slug", "p"."area", "p"."latitude", "p"."longitude", "p"."open_24h", "p"."phone";


ALTER VIEW "public"."app_pharmacies" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."bed_availability_logs" (
    "id" bigint NOT NULL,
    "hospital_id" integer NOT NULL,
    "total_dengue_beds" integer,
    "available_dengue_beds" integer,
    "total_icu_beds" integer,
    "available_icu_beds" integer,
    "updated_by" "uuid",
    "recorded_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "bed_availability_logs_available_dengue_beds_check" CHECK (("available_dengue_beds" >= 0)),
    CONSTRAINT "bed_availability_logs_available_icu_beds_check" CHECK (("available_icu_beds" >= 0)),
    CONSTRAINT "bed_availability_logs_check" CHECK (("available_dengue_beds" <= "total_dengue_beds")),
    CONSTRAINT "bed_availability_logs_check1" CHECK (("available_icu_beds" <= "total_icu_beds")),
    CONSTRAINT "bed_availability_logs_total_dengue_beds_check" CHECK (("total_dengue_beds" >= 0)),
    CONSTRAINT "bed_availability_logs_total_icu_beds_check" CHECK (("total_icu_beds" >= 0))
);


ALTER TABLE "public"."bed_availability_logs" OWNER TO "postgres";


ALTER TABLE "public"."bed_availability_logs" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."bed_availability_logs_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."dengue_cases" (
    "id" bigint NOT NULL,
    "district_id" integer NOT NULL,
    "report_date" "date" NOT NULL,
    "new_cases" integer DEFAULT 0 NOT NULL,
    "hospitalizations" integer,
    "deaths" integer,
    "source" "text" DEFAULT 'DGHS'::"text" NOT NULL,
    "is_simulated" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "dengue_cases_deaths_check" CHECK (("deaths" >= 0)),
    CONSTRAINT "dengue_cases_hospitalizations_check" CHECK (("hospitalizations" >= 0)),
    CONSTRAINT "dengue_cases_new_cases_check" CHECK (("new_cases" >= 0))
);


ALTER TABLE "public"."dengue_cases" OWNER TO "postgres";


ALTER TABLE "public"."dengue_cases" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."dengue_cases_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."districts" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."districts_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."divisions" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."divisions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."emergency_contacts" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."emergency_contacts_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."followed_districts" (
    "user_id" "uuid" NOT NULL,
    "district_id" integer NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."followed_districts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."hospital_staff" (
    "id" bigint NOT NULL,
    "user_id" "uuid" NOT NULL,
    "hospital_id" integer NOT NULL,
    "designation" "text",
    "approval_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "approved_by" "uuid",
    "approved_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "hospital_staff_approval_status_check" CHECK (("approval_status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."hospital_staff" OWNER TO "postgres";


ALTER TABLE "public"."hospital_staff" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."hospital_staff_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."hospitals" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."hospitals_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."medicine_stock" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."medicine_stock_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."medicines" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."medicines_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."outbreak_simulations" (
    "id" bigint NOT NULL,
    "district_id" integer NOT NULL,
    "created_by" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "additional_cases" integer NOT NULL,
    "additional_rainfall_mm" numeric(8,2),
    "description" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "completed_at" timestamp with time zone,
    CONSTRAINT "outbreak_simulations_additional_cases_check" CHECK (("additional_cases" >= 0)),
    CONSTRAINT "outbreak_simulations_additional_rainfall_mm_check" CHECK (("additional_rainfall_mm" >= (0)::numeric)),
    CONSTRAINT "outbreak_simulations_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'running'::"text", 'completed'::"text", 'failed'::"text"])))
);


ALTER TABLE "public"."outbreak_simulations" OWNER TO "postgres";


ALTER TABLE "public"."outbreak_simulations" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."outbreak_simulations_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."patient_referrals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "patient_district_id" integer NOT NULL,
    "hospital_id" integer NOT NULL,
    "backup_hospital_1_id" integer,
    "backup_hospital_2_id" integer,
    "severity" "text" NOT NULL,
    "needs_icu" boolean DEFAULT false NOT NULL,
    "recommendation_reason" "text",
    "backup_1_reason" "text",
    "backup_2_reason" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "responded_by" "uuid",
    "responded_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "patient_referrals_severity_check" CHECK (("severity" = ANY (ARRAY['no_warning_signs'::"text", 'warning_signs'::"text", 'severe'::"text"]))),
    CONSTRAINT "patient_referrals_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'accepted'::"text", 'declined'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."patient_referrals" OWNER TO "postgres";


ALTER TABLE "public"."pharmacies" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."pharmacies_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "full_name" "text",
    "phone" "text",
    "home_district_id" integer,
    "role" "text" DEFAULT 'public_user'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "profiles_role_check" CHECK (("role" = ANY (ARRAY['public_user'::"text", 'hospital_staff'::"text", 'admin'::"text"])))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."risk_alerts" (
    "id" bigint NOT NULL,
    "user_id" "uuid" NOT NULL,
    "district_id" integer NOT NULL,
    "prediction_id" bigint NOT NULL,
    "title" "text" NOT NULL,
    "message" "text" NOT NULL,
    "risk_level" "text" NOT NULL,
    "channel" "text" DEFAULT 'in_app'::"text" NOT NULL,
    "delivery_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "is_read" boolean DEFAULT false NOT NULL,
    "sent_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "risk_alerts_channel_check" CHECK (("channel" = ANY (ARRAY['in_app'::"text", 'email'::"text", 'sms'::"text"]))),
    CONSTRAINT "risk_alerts_delivery_status_check" CHECK (("delivery_status" = ANY (ARRAY['pending'::"text", 'sent'::"text", 'failed'::"text"]))),
    CONSTRAINT "risk_alerts_risk_level_check" CHECK (("risk_level" = ANY (ARRAY['high'::"text", 'very_high'::"text"])))
);


ALTER TABLE "public"."risk_alerts" OWNER TO "postgres";


ALTER TABLE "public"."risk_alerts" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."risk_alerts_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."risk_forecasts" (
    "id" bigint NOT NULL,
    "prediction_id" bigint NOT NULL,
    "forecast_date" "date" NOT NULL,
    "predicted_score" numeric(5,2) NOT NULL,
    "predicted_level" "text" NOT NULL,
    "reasoning" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "risk_forecasts_predicted_level_check" CHECK (("predicted_level" = ANY (ARRAY['low'::"text", 'moderate'::"text", 'high'::"text", 'very_high'::"text"]))),
    CONSTRAINT "risk_forecasts_predicted_score_check" CHECK ((("predicted_score" >= (0)::numeric) AND ("predicted_score" <= (100)::numeric)))
);


ALTER TABLE "public"."risk_forecasts" OWNER TO "postgres";


ALTER TABLE "public"."risk_forecasts" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."risk_forecasts_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."risk_predictions" (
    "id" bigint NOT NULL,
    "district_id" integer NOT NULL,
    "risk_score" numeric(5,2) NOT NULL,
    "risk_level" "text" NOT NULL,
    "reasoning" "text",
    "approval_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "approved_by" "uuid",
    "approved_at" timestamp with time zone,
    "is_simulated" boolean DEFAULT false NOT NULL,
    "predicted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "risk_predictions_approval_status_check" CHECK (("approval_status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text", 'overridden'::"text"]))),
    CONSTRAINT "risk_predictions_risk_level_check" CHECK (("risk_level" = ANY (ARRAY['low'::"text", 'moderate'::"text", 'high'::"text", 'very_high'::"text"]))),
    CONSTRAINT "risk_predictions_risk_score_check" CHECK ((("risk_score" >= (0)::numeric) AND ("risk_score" <= (100)::numeric)))
);


ALTER TABLE "public"."risk_predictions" OWNER TO "postgres";


ALTER TABLE "public"."risk_predictions" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."risk_predictions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."weather_data" (
    "id" bigint NOT NULL,
    "district_id" integer NOT NULL,
    "record_date" "date" NOT NULL,
    "rainfall_mm" numeric(8,2),
    "temperature_c" numeric(5,2),
    "humidity" numeric(5,2),
    "waterlogging" boolean,
    "source" "text",
    "is_simulated" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "weather_data_humidity_check" CHECK ((("humidity" >= (0)::numeric) AND ("humidity" <= (100)::numeric))),
    CONSTRAINT "weather_data_rainfall_mm_check" CHECK (("rainfall_mm" >= (0)::numeric))
);


ALTER TABLE "public"."weather_data" OWNER TO "postgres";


ALTER TABLE "public"."weather_data" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."weather_data_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE ONLY "public"."agent_action_plans"
    ADD CONSTRAINT "agent_action_plans_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."agent_actions"
    ADD CONSTRAINT "agent_actions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."agent_logs"
    ADD CONSTRAINT "agent_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."bed_availability_logs"
    ADD CONSTRAINT "bed_availability_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."dengue_cases"
    ADD CONSTRAINT "dengue_cases_district_id_report_date_is_simulated_key" UNIQUE ("district_id", "report_date", "is_simulated");



ALTER TABLE ONLY "public"."dengue_cases"
    ADD CONSTRAINT "dengue_cases_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."districts"
    ADD CONSTRAINT "districts_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."districts"
    ADD CONSTRAINT "districts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."districts"
    ADD CONSTRAINT "districts_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."divisions"
    ADD CONSTRAINT "divisions_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."divisions"
    ADD CONSTRAINT "divisions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."emergency_contacts"
    ADD CONSTRAINT "emergency_contacts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."emergency_contacts"
    ADD CONSTRAINT "emergency_contacts_source_id_key" UNIQUE ("source_id");



ALTER TABLE ONLY "public"."followed_districts"
    ADD CONSTRAINT "followed_districts_pkey" PRIMARY KEY ("user_id", "district_id");



ALTER TABLE ONLY "public"."hospital_staff"
    ADD CONSTRAINT "hospital_staff_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."hospital_staff"
    ADD CONSTRAINT "hospital_staff_user_id_hospital_id_key" UNIQUE ("user_id", "hospital_id");



ALTER TABLE ONLY "public"."hospitals"
    ADD CONSTRAINT "hospitals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."hospitals"
    ADD CONSTRAINT "hospitals_source_id_key" UNIQUE ("source_id");



ALTER TABLE ONLY "public"."medicine_stock"
    ADD CONSTRAINT "medicine_stock_medicine_id_hospital_id_key" UNIQUE ("medicine_id", "hospital_id");



ALTER TABLE ONLY "public"."medicine_stock"
    ADD CONSTRAINT "medicine_stock_medicine_id_pharmacy_id_key" UNIQUE ("medicine_id", "pharmacy_id");



ALTER TABLE ONLY "public"."medicine_stock"
    ADD CONSTRAINT "medicine_stock_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."medicines"
    ADD CONSTRAINT "medicines_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."medicines"
    ADD CONSTRAINT "medicines_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."outbreak_simulations"
    ADD CONSTRAINT "outbreak_simulations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."patient_referrals"
    ADD CONSTRAINT "patient_referrals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."pharmacies"
    ADD CONSTRAINT "pharmacies_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."pharmacies"
    ADD CONSTRAINT "pharmacies_source_id_key" UNIQUE ("source_id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."risk_alerts"
    ADD CONSTRAINT "risk_alerts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."risk_alerts"
    ADD CONSTRAINT "risk_alerts_user_id_prediction_id_channel_key" UNIQUE ("user_id", "prediction_id", "channel");



ALTER TABLE ONLY "public"."risk_forecasts"
    ADD CONSTRAINT "risk_forecasts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."risk_forecasts"
    ADD CONSTRAINT "risk_forecasts_prediction_id_forecast_date_key" UNIQUE ("prediction_id", "forecast_date");



ALTER TABLE ONLY "public"."risk_predictions"
    ADD CONSTRAINT "risk_predictions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."weather_data"
    ADD CONSTRAINT "weather_data_district_id_record_date_is_simulated_key" UNIQUE ("district_id", "record_date", "is_simulated");



ALTER TABLE ONLY "public"."weather_data"
    ADD CONSTRAINT "weather_data_pkey" PRIMARY KEY ("id");



CREATE INDEX "idx_agent_actions_plan" ON "public"."agent_actions" USING "btree" ("plan_id");



CREATE INDEX "idx_agent_logs_created" ON "public"."agent_logs" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_agent_plans_district" ON "public"."agent_action_plans" USING "btree" ("district_id");



CREATE INDEX "idx_bed_logs_hospital" ON "public"."bed_availability_logs" USING "btree" ("hospital_id", "recorded_at" DESC);



CREATE INDEX "idx_districts_division" ON "public"."districts" USING "btree" ("division_id");



CREATE INDEX "idx_emergency_district" ON "public"."emergency_contacts" USING "btree" ("district_id");



CREATE INDEX "idx_followed_districts_district" ON "public"."followed_districts" USING "btree" ("district_id");



CREATE INDEX "idx_hospital_staff_hospital" ON "public"."hospital_staff" USING "btree" ("hospital_id");



CREATE INDEX "idx_hospitals_district" ON "public"."hospitals" USING "btree" ("district_id");



CREATE INDEX "idx_pharmacies_district" ON "public"."pharmacies" USING "btree" ("district_id");



CREATE INDEX "idx_profiles_home_district" ON "public"."profiles" USING "btree" ("home_district_id");



CREATE INDEX "idx_referrals_hospital" ON "public"."patient_referrals" USING "btree" ("hospital_id", "status");



CREATE INDEX "idx_risk_alerts_user" ON "public"."risk_alerts" USING "btree" ("user_id", "is_read");



CREATE INDEX "idx_risk_predictions_approval" ON "public"."risk_predictions" USING "btree" ("approval_status");



CREATE INDEX "idx_risk_predictions_district" ON "public"."risk_predictions" USING "btree" ("district_id", "predicted_at" DESC);



CREATE INDEX "idx_simulations_district" ON "public"."outbreak_simulations" USING "btree" ("district_id");



CREATE INDEX "idx_stock_hospital" ON "public"."medicine_stock" USING "btree" ("hospital_id");



CREATE INDEX "idx_stock_pharmacy" ON "public"."medicine_stock" USING "btree" ("pharmacy_id");



CREATE OR REPLACE TRIGGER "hospital_bed_update_trigger" BEFORE UPDATE ON "public"."hospitals" FOR EACH ROW EXECUTE FUNCTION "public"."log_bed_update"();



ALTER TABLE ONLY "public"."agent_action_plans"
    ADD CONSTRAINT "agent_action_plans_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."agent_action_plans"
    ADD CONSTRAINT "agent_action_plans_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."agent_action_plans"
    ADD CONSTRAINT "agent_action_plans_simulation_id_fkey" FOREIGN KEY ("simulation_id") REFERENCES "public"."outbreak_simulations"("id");



ALTER TABLE ONLY "public"."agent_actions"
    ADD CONSTRAINT "agent_actions_destination_stock_id_fkey" FOREIGN KEY ("destination_stock_id") REFERENCES "public"."medicine_stock"("id");



ALTER TABLE ONLY "public"."agent_actions"
    ADD CONSTRAINT "agent_actions_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."agent_actions"
    ADD CONSTRAINT "agent_actions_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "public"."hospitals"("id");



ALTER TABLE ONLY "public"."agent_actions"
    ADD CONSTRAINT "agent_actions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "public"."agent_action_plans"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."agent_actions"
    ADD CONSTRAINT "agent_actions_prediction_id_fkey" FOREIGN KEY ("prediction_id") REFERENCES "public"."risk_predictions"("id");



ALTER TABLE ONLY "public"."agent_actions"
    ADD CONSTRAINT "agent_actions_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."agent_actions"
    ADD CONSTRAINT "agent_actions_source_stock_id_fkey" FOREIGN KEY ("source_stock_id") REFERENCES "public"."medicine_stock"("id");



ALTER TABLE ONLY "public"."agent_logs"
    ADD CONSTRAINT "agent_logs_action_id_fkey" FOREIGN KEY ("action_id") REFERENCES "public"."agent_actions"("id");



ALTER TABLE ONLY "public"."agent_logs"
    ADD CONSTRAINT "agent_logs_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."agent_logs"
    ADD CONSTRAINT "agent_logs_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "public"."agent_action_plans"("id");



ALTER TABLE ONLY "public"."bed_availability_logs"
    ADD CONSTRAINT "bed_availability_logs_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "public"."hospitals"("id");



ALTER TABLE ONLY "public"."bed_availability_logs"
    ADD CONSTRAINT "bed_availability_logs_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."dengue_cases"
    ADD CONSTRAINT "dengue_cases_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."districts"
    ADD CONSTRAINT "districts_division_id_fkey" FOREIGN KEY ("division_id") REFERENCES "public"."divisions"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."emergency_contacts"
    ADD CONSTRAINT "emergency_contacts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."followed_districts"
    ADD CONSTRAINT "followed_districts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."followed_districts"
    ADD CONSTRAINT "followed_districts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."hospital_staff"
    ADD CONSTRAINT "hospital_staff_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."hospital_staff"
    ADD CONSTRAINT "hospital_staff_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "public"."hospitals"("id");



ALTER TABLE ONLY "public"."hospital_staff"
    ADD CONSTRAINT "hospital_staff_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."hospitals"
    ADD CONSTRAINT "hospitals_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."medicine_stock"
    ADD CONSTRAINT "medicine_stock_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "public"."hospitals"("id");



ALTER TABLE ONLY "public"."medicine_stock"
    ADD CONSTRAINT "medicine_stock_medicine_id_fkey" FOREIGN KEY ("medicine_id") REFERENCES "public"."medicines"("id");



ALTER TABLE ONLY "public"."medicine_stock"
    ADD CONSTRAINT "medicine_stock_pharmacy_id_fkey" FOREIGN KEY ("pharmacy_id") REFERENCES "public"."pharmacies"("id");



ALTER TABLE ONLY "public"."outbreak_simulations"
    ADD CONSTRAINT "outbreak_simulations_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."outbreak_simulations"
    ADD CONSTRAINT "outbreak_simulations_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."patient_referrals"
    ADD CONSTRAINT "patient_referrals_backup_hospital_1_id_fkey" FOREIGN KEY ("backup_hospital_1_id") REFERENCES "public"."hospitals"("id");



ALTER TABLE ONLY "public"."patient_referrals"
    ADD CONSTRAINT "patient_referrals_backup_hospital_2_id_fkey" FOREIGN KEY ("backup_hospital_2_id") REFERENCES "public"."hospitals"("id");



ALTER TABLE ONLY "public"."patient_referrals"
    ADD CONSTRAINT "patient_referrals_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "public"."hospitals"("id");



ALTER TABLE ONLY "public"."patient_referrals"
    ADD CONSTRAINT "patient_referrals_patient_district_id_fkey" FOREIGN KEY ("patient_district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."patient_referrals"
    ADD CONSTRAINT "patient_referrals_responded_by_fkey" FOREIGN KEY ("responded_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."patient_referrals"
    ADD CONSTRAINT "patient_referrals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."pharmacies"
    ADD CONSTRAINT "pharmacies_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_home_district_id_fkey" FOREIGN KEY ("home_district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."risk_alerts"
    ADD CONSTRAINT "risk_alerts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."risk_alerts"
    ADD CONSTRAINT "risk_alerts_prediction_id_fkey" FOREIGN KEY ("prediction_id") REFERENCES "public"."risk_predictions"("id");



ALTER TABLE ONLY "public"."risk_alerts"
    ADD CONSTRAINT "risk_alerts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."risk_forecasts"
    ADD CONSTRAINT "risk_forecasts_prediction_id_fkey" FOREIGN KEY ("prediction_id") REFERENCES "public"."risk_predictions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."risk_predictions"
    ADD CONSTRAINT "risk_predictions_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."risk_predictions"
    ADD CONSTRAINT "risk_predictions_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id");



ALTER TABLE ONLY "public"."weather_data"
    ADD CONSTRAINT "weather_data_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id");



CREATE POLICY "Admin access" ON "public"."agent_action_plans" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."agent_actions" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."agent_logs" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."bed_availability_logs" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."dengue_cases" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."districts" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."divisions" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."emergency_contacts" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."followed_districts" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."hospital_staff" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."hospitals" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."medicine_stock" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."medicines" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."outbreak_simulations" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."patient_referrals" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."pharmacies" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."profiles" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."risk_alerts" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."risk_forecasts" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."risk_predictions" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admin access" ON "public"."weather_data" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Public can view active hospitals" ON "public"."hospitals" FOR SELECT TO "authenticated", "anon" USING (("is_active" = true));



CREATE POLICY "Public can view approved forecasts" ON "public"."risk_forecasts" FOR SELECT TO "authenticated", "anon" USING ((EXISTS ( SELECT 1
   FROM "public"."risk_predictions" "p"
  WHERE (("p"."id" = "risk_forecasts"."prediction_id") AND ("p"."approval_status" = 'approved'::"text") AND ("p"."is_simulated" = false)))));



CREATE POLICY "Public can view approved risk" ON "public"."risk_predictions" FOR SELECT TO "authenticated", "anon" USING ((("approval_status" = 'approved'::"text") AND ("is_simulated" = false)));



CREATE POLICY "Public can view districts" ON "public"."districts" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public can view divisions" ON "public"."divisions" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public can view emergency contacts" ON "public"."emergency_contacts" FOR SELECT TO "authenticated", "anon" USING (("is_active" = true));



CREATE POLICY "Public can view medicine stock" ON "public"."medicine_stock" FOR SELECT TO "authenticated", "anon" USING (((EXISTS ( SELECT 1
   FROM "public"."hospitals" "h"
  WHERE (("h"."id" = "medicine_stock"."hospital_id") AND ("h"."is_active" = true)))) OR (EXISTS ( SELECT 1
   FROM "public"."pharmacies" "p"
  WHERE (("p"."id" = "medicine_stock"."pharmacy_id") AND ("p"."is_active" = true))))));



CREATE POLICY "Public can view medicines" ON "public"."medicines" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public can view pharmacies" ON "public"."pharmacies" FOR SELECT TO "authenticated", "anon" USING (("is_active" = true));



CREATE POLICY "Public can view real dengue cases" ON "public"."dengue_cases" FOR SELECT TO "authenticated", "anon" USING (("is_simulated" = false));



CREATE POLICY "Public can view real weather" ON "public"."weather_data" FOR SELECT TO "authenticated", "anon" USING (("is_simulated" = false));



CREATE POLICY "Staff can update assigned hospital" ON "public"."hospitals" FOR UPDATE TO "authenticated" USING ("public"."is_approved_staff"("id")) WITH CHECK ("public"."is_approved_staff"("id"));



CREATE POLICY "Staff can view assigned hospital" ON "public"."hospitals" FOR SELECT TO "authenticated" USING ("public"."is_approved_staff"("id"));



CREATE POLICY "Staff can view assigned referrals" ON "public"."patient_referrals" FOR SELECT TO "authenticated" USING ("public"."is_approved_staff"("hospital_id"));



CREATE POLICY "Staff can view hospital bed history" ON "public"."bed_availability_logs" FOR SELECT TO "authenticated" USING ("public"."is_approved_staff"("hospital_id"));



CREATE POLICY "Staff can view own assignment" ON "public"."hospital_staff" FOR SELECT TO "authenticated" USING (("user_id" = "auth"."uid"()));



CREATE POLICY "Users can follow districts" ON "public"."followed_districts" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can unfollow districts" ON "public"."followed_districts" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own alerts" ON "public"."risk_alerts" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own profile" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "id")) WITH CHECK (("auth"."uid"() = "id"));



CREATE POLICY "Users can view followed districts" ON "public"."followed_districts" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view own alerts" ON "public"."risk_alerts" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view own profile" ON "public"."profiles" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "id"));



CREATE POLICY "Users can view own referrals" ON "public"."patient_referrals" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



ALTER TABLE "public"."agent_action_plans" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."agent_actions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."agent_logs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."bed_availability_logs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."dengue_cases" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."districts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."divisions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."emergency_contacts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."followed_districts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."hospital_staff" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."hospitals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."medicine_stock" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."medicines" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."outbreak_simulations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."patient_referrals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."pharmacies" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."risk_alerts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."risk_forecasts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."risk_predictions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."weather_data" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_admin"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_admin"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."is_approved_staff"("target_hospital_id" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_approved_staff"("target_hospital_id" integer) TO "authenticated";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."agent_action_plans" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."agent_action_plans" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."agent_action_plans" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."agent_actions" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."agent_actions" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."agent_actions" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."agent_logs" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."agent_logs" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."agent_logs" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."districts" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."districts" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."districts" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."emergency_contacts" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."emergency_contacts" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."emergency_contacts" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_ambulances" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_ambulances" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_ambulances" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."divisions" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."divisions" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."divisions" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_districts" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_districts" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_districts" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."hospitals" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."hospitals" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."hospitals" TO "service_role";



GRANT UPDATE("total_dengue_beds") ON TABLE "public"."hospitals" TO "authenticated";



GRANT UPDATE("available_dengue_beds") ON TABLE "public"."hospitals" TO "authenticated";



GRANT UPDATE("total_icu_beds") ON TABLE "public"."hospitals" TO "authenticated";



GRANT UPDATE("available_icu_beds") ON TABLE "public"."hospitals" TO "authenticated";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_hospitals" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_hospitals" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_hospitals" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."medicine_stock" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."medicine_stock" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."medicine_stock" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."medicines" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."medicines" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."medicines" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."pharmacies" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."pharmacies" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."pharmacies" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_pharmacies" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_pharmacies" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."app_pharmacies" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."bed_availability_logs" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."bed_availability_logs" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."bed_availability_logs" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."dengue_cases" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."dengue_cases" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."dengue_cases" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."followed_districts" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."followed_districts" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."followed_districts" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."hospital_staff" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."hospital_staff" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."hospital_staff" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."outbreak_simulations" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."outbreak_simulations" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."outbreak_simulations" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."patient_referrals" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."patient_referrals" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."patient_referrals" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."profiles" TO "service_role";
GRANT SELECT ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("full_name") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("phone") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("home_district_id") ON TABLE "public"."profiles" TO "authenticated";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."risk_alerts" TO "service_role";
GRANT SELECT ON TABLE "public"."risk_alerts" TO "authenticated";



GRANT UPDATE("is_read") ON TABLE "public"."risk_alerts" TO "authenticated";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."risk_forecasts" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."risk_forecasts" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."risk_forecasts" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."risk_predictions" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."risk_predictions" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."risk_predictions" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."weather_data" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."weather_data" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."weather_data" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";







