import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import awsConfig from './awsConfig';
import { Amplify } from 'aws-amplify';

// Configure Amplify
Amplify.configure(awsConfig);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
