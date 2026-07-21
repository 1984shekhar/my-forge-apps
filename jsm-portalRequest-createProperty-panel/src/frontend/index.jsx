import React, { useState, useEffect } from 'react';
import ForgeReconciler, { Textfield, Label, HelperMessage, ErrorMessage, Text } from '@forge/react';
import { view } from '@forge/bridge';

const App = () => {
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  // On mount: tell JSM the panel starts as invalid (field is empty)
  useEffect(() => {
    const init = async () => {
      try {
        await view.submit({ fields: [], isValid: false });
      } catch (err) {
        // non-fatal
      }
    };
    init();
  }, []);

  const handleChange = async (e) => {
    const inputValue = e.target.value;
    setValue(inputValue);

    const isValid = inputValue.trim().length > 0;
    setError(!isValid);

    const property = {
      key: 'project-name',
      value: inputValue,
    };

    try {
      await view.submit({
        fields: [property],
        isValid,
      });
    } catch (err) {
      // view.submit errors are non-fatal
    }
  };

  return (
    <>
      <Label labelFor="project-name-field">Project Name</Label>
      <Textfield
        id="project-name-field"
        value={value}
        onChange={handleChange}
        placeholder="Enter project name..."
      />
      {error
        ? <ErrorMessage>Project name is required to submit the request.</ErrorMessage>
        : <HelperMessage>This will be saved as an issue property on the created request.</HelperMessage>
      }
    </>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
