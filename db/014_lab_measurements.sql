-- Private measured results tied to an actual sample investigation report.
-- No values are exposed through public records or trust scores automatically.
CREATE TABLE lab_measurements (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 report_id bigint NOT NULL REFERENCES investigation_reports(record_id),
 author_id bigint NOT NULL REFERENCES accounts,
 metric text NOT NULL CHECK(length(trim(metric)) BETWEEN 2 AND 160),
 method_reference text NOT NULL CHECK(length(trim(method_reference)) BETWEEN 5 AND 300),
 measured_on date NOT NULL,
 result_kind text NOT NULL CHECK(result_kind IN ('numeric','less-than','greater-than','not-detected','qualitative')),
 measured_value numeric,
 unit text,
 qualitative_result text,
 uncertainty numeric CHECK(uncertainty IS NULL OR uncertainty>=0),
 detection_limit numeric CHECK(detection_limit IS NULL OR detection_limit>=0),
 replicate_count int NOT NULL CHECK(replicate_count BETWEEN 1 AND 1000),
 instrument text NOT NULL CHECK(length(trim(instrument)) BETWEEN 2 AND 200),
 calibration text NOT NULL CHECK(length(trim(calibration)) BETWEEN 10 AND 500),
 conditions text NOT NULL CHECK(length(trim(conditions)) BETWEEN 20 AND 2000),
 controls text NOT NULL CHECK(length(trim(controls)) BETWEEN 10 AND 1000),
 limitations text NOT NULL CHECK(length(trim(limitations)) BETWEEN 20 AND 1000),
 proof_ref text NOT NULL CHECK(proof_ref ~ '^[A-Za-z0-9_-]{6,64}$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK((result_kind IN ('numeric','less-than','greater-than') AND measured_value IS NOT NULL AND unit IS NOT NULL AND length(trim(unit)) BETWEEN 1 AND 40 AND qualitative_result IS NULL)
 OR (result_kind='not-detected' AND measured_value IS NULL AND detection_limit IS NOT NULL AND unit IS NOT NULL AND length(trim(unit)) BETWEEN 1 AND 40 AND qualitative_result IS NULL)
 OR (result_kind='qualitative' AND measured_value IS NULL AND unit IS NULL AND uncertainty IS NULL AND detection_limit IS NULL AND qualitative_result IS NOT NULL AND length(trim(qualitative_result)) BETWEEN 2 AND 500)),
 CHECK(uncertainty IS NULL OR result_kind='numeric')
);
CREATE INDEX lab_measurements_report ON lab_measurements(report_id,id DESC);
CREATE TABLE lab_measurement_decisions(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 measurement_id bigint NOT NULL REFERENCES lab_measurements,
 reviewer_id bigint NOT NULL REFERENCES accounts,
 stage text NOT NULL CHECK(stage IN ('review','withdraw')),
 outcome text NOT NULL CHECK(outcome IN ('source-confirmed','insufficient','withdrawn')),
 rationale text NOT NULL CHECK(length(trim(rationale)) BETWEEN 30 AND 2000),
 decided_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(measurement_id,stage),
 CHECK((stage='withdraw')=(outcome='withdrawn'))
);
