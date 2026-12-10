import { createReactInlineContentSpec } from "@blocknote/react";

import { PageMentionLink } from "./PageMentionLink";

/** `@` ile eklenen sayfa bağlantısı (F-15). Backend aynı türü `props.pageId` ile kabul eder (R-09). */
export const pageMentionSpec = createReactInlineContentSpec(
  { type: "pageMention", propSchema: { pageId: { default: "" } }, content: "none" },
  { render: ({ inlineContent }) => <PageMentionLink pageId={inlineContent.props.pageId} /> },
);
