import Resolver from '@forge/resolver';

const resolver = new Resolver();

// No resolvers needed for this app.
// - portalRequestCreatePropertyPanel: uses view.submit() from @forge/bridge directly
// - portalRequestDetail: reads saved data from context.extension.request.properties

export const handler = resolver.getDefinitions();
