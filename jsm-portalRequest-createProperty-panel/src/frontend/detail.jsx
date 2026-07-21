import React from 'react';
import ForgeReconciler, { Text, SectionMessage } from '@forge/react';
import { useProductContext } from '@forge/react';

const App = () => {
  const context = useProductContext();

  if (!context) {
    return <Text>Loading...</Text>;
  }

  // Actual structure: context.extension.request.properties.value.fields = [{key, value}]
  const fields = context?.extension?.request?.properties?.value?.fields || [];
  const projectName = fields.find(f => f.key === 'project-name')?.value;

  return (
    <SectionMessage appearance={projectName ? 'confirmation' : 'information'}>
      {projectName
        ? <Text>Project Name: {projectName}</Text>
        : <Text>No project name was saved with this request.</Text>
      }
    </SectionMessage>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
