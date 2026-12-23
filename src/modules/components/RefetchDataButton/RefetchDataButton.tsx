import { useStore } from "@/hooks";
import { Button, message } from "antd";
import { observer } from "mobx-react-lite";
import { useState } from "react";

export const RefetchDataButton = observer(() => {
  const {
    projects: { fetchTableData },
  } = useStore();
  const [isLoading, setLoading] = useState(false);

  return (
    <Button
      onClick={async () => {
        setLoading(true);
        try {
          await fetchTableData();
        } catch {
          message.error("Failed to refetch the database. Please try again.");
        } finally {
          setLoading(false);
        }
      }}
      disabled={isLoading}
    >
      Refetch Database
    </Button>
  );
});
