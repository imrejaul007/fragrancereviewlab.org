-- Private source-specific retention rights, not provider access or public redistribution.
CREATE TABLE provider_permissions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 permission_ref text UNIQUE NOT NULL CHECK(permission_ref ~ '^[A-Za-z0-9_-]{6,64}$'),
 company_id bigint NOT NULL REFERENCES records,
 category text NOT NULL CHECK(category IN ('reputation','social')),
 platform text NOT NULL CHECK(platform IN ('Google Maps','Trustpilot','Instagram','Facebook','LinkedIn','TikTok','YouTube','X')),
 profile text NOT NULL CHECK(length(trim(profile)) BETWEEN 1 AND 160),
 access text NOT NULL CHECK(access IN ('authorized-api','licensed-export')),
 valid_from date NOT NULL,
 retain_until date NOT NULL CHECK(retain_until>=valid_from),
 scope text NOT NULL CHECK(length(trim(scope)) BETWEEN 30 AND 1000),
 author_id bigint NOT NULL REFERENCES accounts,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK((category='reputation' AND platform IN ('Google Maps','Trustpilot')) OR
       (category='social' AND platform IN ('Instagram','Facebook','LinkedIn','TikTok','YouTube','X')))
);
CREATE TABLE provider_permission_decisions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 permission_id bigint NOT NULL REFERENCES provider_permissions,
 reviewer_id bigint NOT NULL REFERENCES accounts,
 stage text NOT NULL CHECK(stage IN ('review','revoke')),
 outcome text NOT NULL CHECK(outcome IN ('approved','rejected','revoked')),
 rationale text NOT NULL CHECK(length(trim(rationale)) BETWEEN 30 AND 1000),
 decided_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(permission_id,stage),
 CHECK((stage='revoke')=(outcome='revoked'))
);
CREATE VIEW current_provider_permissions AS
 SELECT p.* FROM provider_permissions p
 JOIN provider_permission_decisions d ON d.permission_id=p.id AND d.stage='review' AND d.outcome='approved'
 JOIN accounts e ON e.id=p.author_id AND e.role='editor' AND e.closed_at IS NULL
 JOIN accounts v ON v.id=d.reviewer_id AND v.role='reviewer' AND v.closed_at IS NULL AND e.id<>v.id
 WHERE p.valid_from<=(now() AT TIME ZONE 'UTC')::date AND p.retain_until>=(now() AT TIME ZONE 'UTC')::date
 AND NOT EXISTS(SELECT 1 FROM provider_permission_decisions w WHERE w.permission_id=p.id AND w.stage='revoke')
 AND NOT EXISTS(SELECT 1 FROM reviewer_recusals x WHERE x.reviewer_id=d.reviewer_id AND x.company_id=p.company_id);
CREATE VIEW provider_observation_status AS
 SELECT o.id,EXISTS(SELECT 1 FROM current_provider_permissions p
  WHERE p.permission_ref=o.details->>'permissionRef' AND p.company_id=o.company_id AND p.category=o.category
  AND p.platform=o.details->>'platform' AND p.access=o.details->>'access'
  AND p.profile=CASE WHEN o.category='reputation' THEN o.details->>'profile' ELSE o.details->>'handle' END
  AND o.observed_on BETWEEN p.valid_from AND p.retain_until) AS permission_current
 FROM source_observations o
 WHERE (o.category='reputation' AND o.details ?| ARRAY['rating','scale','count'])
    OR (o.category='social' AND o.details ? 'followers');
