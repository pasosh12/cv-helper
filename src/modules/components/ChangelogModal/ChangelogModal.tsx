import { Fragment, useEffect, useState } from "react";
import { Button, Checkbox, Modal, Typography } from "antd";
import { changelog, CHANGELOG_VERSION } from "@/modules/constants";

const { Title, Paragraph, Text } = Typography;

const STORAGE_KEY = "cv-helper-changelog-seen-version";
// The modal can't be closed for this long, so it isn't dismissed by accident
// before it's been read.
const MIN_OPEN_SECONDS = 5;

const hasSeenLatestChangelog = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === CHANGELOG_VERSION;
  } catch {
    return true;
  }
};

const markChangelogAsSeen = () => {
  try {
    localStorage.setItem(STORAGE_KEY, CHANGELOG_VERSION);
  } catch {
    // Ignore storage errors (e.g. private browsing) - modal will just reappear next time.
  }
};

const URL_PATTERN = /(https?:\/\/[^\s]+)/g;

const withLinks = (text: string) =>
  text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <a key={index} href={part} target="_blank" rel="noreferrer">
        {part}
      </a>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );

/**
 * "What's new" - shown on every load until the user ticks "I've read the
 * updates" before closing it, and not closable for the first few seconds.
 */
export const ChangelogModal = () => {
  const [open, setOpen] = useState(() => !hasSeenLatestChangelog());
  const [secondsLeft, setSecondsLeft] = useState(MIN_OPEN_SECONDS);
  const [isAcknowledged, setIsAcknowledged] = useState(false);
  const canClose = secondsLeft === 0;

  useEffect(() => {
    if (!open || canClose) return;
    const timeoutId = setTimeout(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timeoutId);
  }, [open, canClose, secondsLeft]);

  const handleClose = () => {
    if (!canClose) return;
    if (isAcknowledged) markChangelogAsSeen();
    setOpen(false);
  };

  return (
    <Modal
      title="What's new"
      open={open}
      onCancel={handleClose}
      closable={canClose}
      maskClosable={canClose}
      keyboard={canClose}
      footer={
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Checkbox
            checked={isAcknowledged}
            onChange={(event) => setIsAcknowledged(event.target.checked)}
          >
            I&apos;ve read the updates, don&apos;t show again
          </Checkbox>
          <Button type="primary" onClick={handleClose} disabled={!canClose}>
            {canClose ? "Got it" : `Got it (${secondsLeft})`}
          </Button>
        </div>
      }
    >
      {changelog.map(({ date, items }) => (
        <div key={date} style={{ marginBottom: 16 }}>
          <Title level={5} style={{ marginBottom: 4 }}>
            {date}
          </Title>
          <ul style={{ paddingLeft: 20, margin: 0 }}>
            {items.map((item) => (
              <li key={item}>
                <Paragraph style={{ marginBottom: 4 }}>
                  <Text>{withLinks(item)}</Text>
                </Paragraph>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Modal>
  );
};
