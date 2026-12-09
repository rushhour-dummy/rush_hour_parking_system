import React from 'react'; // Import the React library for building the user interface.
import ReactDOM from 'react-dom/client'; // Import the ReactDOM library for rendering the React application.
import App from './App.jsx'; // Import the main application component.
import './styles.css'; // Import the global styles for the application.

// Renders the main application component within the root element, wrapped in React.StrictMode.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
