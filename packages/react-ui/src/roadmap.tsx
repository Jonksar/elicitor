import type { RoadmapStage, RoadmapTransport } from "@elicitor/core";
import { useElicitor, useRoadmap } from "@elicitor/react";
import { type ReactElement, type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { formatMessage, type MessageOverrides, type Messages, resolveMessages } from "./i18n.ts";
import { type ColorScheme, Notice, rootProps } from "./parts.tsx";
import type { RenderError } from "./report-thread.tsx";

export interface RoadmapProps {
  readonly transport: RoadmapTransport;
  readonly onSuggest?: () => void;
  readonly showTitle?: boolean;
  /** A one-line subtitle under each stage heading, such as "Coming next". Defaults to true. */
  readonly showStageHints?: boolean;
  readonly colorScheme?: ColorScheme;
  readonly className?: string;
  readonly renderError?: RenderError;
  /** Used without an ElicitorProvider. The provider's locale and messages take priority. */
  readonly locale?: string;
  readonly messages?: MessageOverrides;
}

const STAGES: ReadonlyArray<RoadmapStage> = ["in_progress", "planned", "considering", "shipped"];

const publicHref = (url?: string): string | undefined => {
  if (!url) return undefined;
  try {
    const { protocol } = new URL(url, "https://example.invalid");
    return protocol === "https:" || protocol === "http:" ? url : undefined;
  } catch {
    return undefined;
  }
};

function Chevron(): ReactElement {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d="M4 10l4-4 4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Clamped to three lines by CSS; the toggle appears only when the text overflows the clamp. */
function Description({
  text,
  titleId,
  m,
}: {
  readonly text: string;
  readonly titleId: string;
  readonly m: Messages;
}): ReactElement {
  const id = useId();
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: new text can overflow a clamped box whose size, and so the observer, does not change.
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || expanded) return;
    const measure = () => setOverflows(node.scrollHeight > node.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [expanded, text]);

  return (
    <>
      <p
        ref={ref}
        id={id}
        className="el-roadmap-description"
        data-clamped={expanded ? undefined : ""}
      >
        {text}
      </p>
      {(overflows || expanded) && (
        <button
          type="button"
          className="el-link el-roadmap-more"
          aria-expanded={expanded}
          aria-controls={id}
          aria-describedby={titleId}
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? m.roadmapShowLess : m.roadmapShowMore}
        </button>
      )}
    </>
  );
}

/** A host-owned roadmap with an optimistic vote toggle for each unfinished item. */
export function Roadmap({
  transport,
  onSuggest,
  showTitle = true,
  showStageHints = true,
  colorScheme = "system",
  className,
  renderError,
  locale = "en",
  messages,
}: RoadmapProps): ReactElement {
  const provider = useElicitor({ optional: true });
  const m = resolveMessages(provider?.locale ?? locale, provider?.messages ?? messages);
  const roadmap = useRoadmap(transport);
  const headingId = useId();
  const retry = () => void roadmap.reload();
  const groups = STAGES.map((stage) => ({
    stage,
    items: roadmap.items
      .filter((item) => item.stage === stage)
      .sort((a, b) => b.votes - a.votes || a.title.localeCompare(b.title)),
  }));
  const hasItems = groups.some((group) => group.items.length > 0);
  let error: ReactNode;
  if (roadmap.error !== null) {
    const custom = renderError?.(roadmap.error, retry);
    error = custom ?? (
      <Notice
        kind="error"
        action={
          roadmap.status === "error" ? (
            <button type="button" className="el-link" onClick={retry}>
              {m.retry}
            </button>
          ) : undefined
        }
      >
        {roadmap.status === "error" ? m.roadmapLoadFailed : m.roadmapVoteFailed}
      </Notice>
    );
  }

  return (
    <section
      {...rootProps(colorScheme, className, "el-standalone el-roadmap")}
      {...(showTitle ? { "aria-labelledby": headingId } : { "aria-label": m.roadmap })}
      aria-busy={roadmap.status === "loading" || undefined}
    >
      {(showTitle || onSuggest) && (
        <div className="el-roadmap-head">
          {showTitle && (
            <h2 id={headingId} className="el-section-title">
              {m.roadmap}
            </h2>
          )}
          {onSuggest && (
            <button type="button" className="el-btn" data-variant="secondary" onClick={onSuggest}>
              {m.roadmapSuggest}
            </button>
          )}
        </div>
      )}
      {error}
      {!hasItems && roadmap.status === "loading" && (
        <p className="el-loading" role="status">
          {m.loading}
        </p>
      )}
      {!hasItems && roadmap.status === "ready" && <p className="el-empty">{m.roadmapEmpty}</p>}
      {hasItems && (
        <div className="el-roadmap-groups">
          {groups.map(({ stage, items }) => (
            <section
              key={stage}
              aria-labelledby={`${headingId}-${stage}`}
              aria-describedby={showStageHints ? `${headingId}-${stage}-hint` : undefined}
            >
              <h3 id={`${headingId}-${stage}`} className="el-roadmap-stage">
                {m[`roadmap_${stage}`]} <span className="el-roadmap-count">({items.length})</span>
              </h3>
              {showStageHints && (
                <p id={`${headingId}-${stage}-hint`} className="el-roadmap-hint">
                  {m[`roadmap_${stage}_hint`]}
                </p>
              )}
              {items.length > 0 && (
                <ul className="el-list">
                  {items.map((item, index) => {
                    const votesId = `${headingId}-${stage}-${index}-votes`;
                    const titleId = `${headingId}-${stage}-${index}-title`;
                    const pending = roadmap.pendingIds.has(item.id);
                    const href = publicHref(item.url);
                    const count = (
                      <>
                        <span aria-hidden="true">{item.votes}</span>
                        <span id={votesId} className="el-visually-hidden">
                          {formatMessage(m.roadmapVotes, { votes: item.votes })}
                        </span>
                      </>
                    );
                    return (
                      <li key={item.id} className="el-roadmap-item">
                        {item.stage === "shipped" ? (
                          <span className="el-roadmap-tally">{count}</span>
                        ) : (
                          <button
                            type="button"
                            className="el-btn el-roadmap-vote"
                            data-variant="secondary"
                            aria-label={formatMessage(m.roadmapVote, { title: item.title })}
                            aria-describedby={votesId}
                            aria-pressed={item.viewerVoted}
                            aria-busy={pending || undefined}
                            disabled={pending || roadmap.status !== "ready"}
                            onClick={() => void roadmap.vote(item.id, !item.viewerVoted)}
                          >
                            <Chevron />
                            {count}
                          </button>
                        )}
                        <div className="el-roadmap-content">
                          <h4 id={titleId} className="el-roadmap-title">
                            {item.title}
                          </h4>
                          {item.description && (
                            <Description text={item.description} titleId={titleId} m={m} />
                          )}
                          {href && (
                            <a className="el-link" href={href}>
                              {formatMessage(m.roadmapDetails, { title: item.title })}
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
