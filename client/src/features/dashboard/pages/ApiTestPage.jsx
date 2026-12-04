import { useEffect, useState } from "react";
import { checkApiHealth, getApiInfo } from "../../../services/healthService";

function ApiTestPage() {
  const [status, setStatus] = useState("Checking...");
  const [apiInfo, setApiInfo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const testConnection = async () => {
      try {
        const [health, info] = await Promise.all([
          checkApiHealth(),
          getApiInfo(),
        ]);

        setStatus(health.message);
        setApiInfo(info.data);
      } catch (err) {
        setStatus("Connection failed");
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to connect to the backend",
        );
      }
    };

    testConnection();
  }, []);

  return (
    <div className="space-y-4 p-6">
      <h1 className="text-2xl font-bold">Backend Connection Test</h1>

      <p>
        API Status: <strong>{status}</strong>
      </p>

      {apiInfo && (
        <pre className="rounded-lg bg-gray-100 p-4">
          {JSON.stringify(apiInfo, null, 2)}
        </pre>
      )}

      {error && (
        <p className="text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export default ApiTestPage;
