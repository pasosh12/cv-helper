import { Tooltip } from "antd";

type Props = {
  /** What to run to bring the CV up to date, e.g. "Update table". */
  action: string;
};

/**
 * Brown-grey dot shown (while auto-sync is on) when the linked CV is behind
 * what the app shows - i.e. clicking `action` would change the doc.
 */
export const OutdatedIndicator = ({ action }: Props) => (
  <Tooltip title={`The CV has changed - run "${action}" to bring it up to date`}>
    <span
      role="status"
      aria-label={`${action} needed`}
      style={{
        display: "inline-block",
        width: 12,
        height: 12,
        borderRadius: "50%",
        backgroundColor: "#8d7b6f",
        boxShadow: "0 0 0 3px rgba(141, 123, 111, 0.25)",
        flexShrink: 0,
      }}
    />
  </Tooltip>
);
