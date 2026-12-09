import app from './app.js'; // Import the Express application instance

// Define the port the server will listen on
const port = process.env.PORT ?? 3001;

// Start the server and log the port it is listening on
app.listen(port, () => console.log(`API on :${port}`));
