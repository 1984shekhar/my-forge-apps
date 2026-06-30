import Resolver from '@forge/resolver';

/**
 * FCF Bulk Edit Invoke Repro – Backend resolver
 *
 * This resolver is intentionally minimal. Its only purpose is to be a
 * target for invoke() calls from the edit UI so we can prove that
 * /forge/context/token rejects the request when the experience is
 * "issue-bulk-edit".
 *
 * In issue-view / issue-create / issue-transition the invoke() succeeds.
 * In issue-bulk-edit the platform injects "issues" and "projects" arrays
 * into the extension context, which the /forge/context/token endpoint's
 * JSON schema does not allow → 400 Bad Request → invoke() never resolves.
 */

interface GetFieldConfigRequest {
  payload?: Record<string, unknown>;
  context?: Record<string, unknown>;
}

interface FieldConfigResponse {
  success: boolean;
  message: string;
  timestamp: string;
}

const resolver = new Resolver();

/**
 * get-field-config – called from the edit UI on mount.
 *
 * In a real app this would fetch configuration needed to render the field
 * editor (e.g. allowed values, validation rules). Here it just returns a
 * success marker so we can confirm the round-trip works (or doesn't).
 */
resolver.define('get-field-config', async (req: GetFieldConfigRequest): Promise<FieldConfigResponse> => {
  console.log('[repro] get-field-config called');
  console.log('[repro] context:', JSON.stringify(req.context ?? {}, null, 2));

  return {
    success: true,
    message: 'Resolver reached successfully – invoke() works in this experience',
    timestamp: new Date().toISOString(),
  };
});

export const handler = resolver.getDefinitions();
