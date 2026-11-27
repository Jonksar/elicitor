import type { RoadmapStage, RoadmapTransport } from "@elicitor/core";
import { useElicitor, useRoadmap } from "@elicitor/react";
import { type ReactElement, type ReactNode, useId } from "react";
import { formatMessage, type MessageOverrides, resolveMessages } from "./i18n.ts";
import { type ColorScheme, Notice, rootProps } from "./parts.tsx";
import type { RenderError } from "./report-thread.tsx";

export interface RoadmapProps {
  readonly transport: RoadmapTransport;
  /** Show these stages in this order. Defaults to in progress, planned, considering, shipped. */
  readonly stages?: ReadonlyArray<RoadmapStage>;
  readonly onSuggest?: () => void;
  readonly showTitle?: boolean;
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

/** A host-owned roadmap with an optimistic vote toggle for each unfinished item. */
export function Roadmap({
  transport,
  stages = STAGES,
  onSuggest,
  showTitle = true,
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
  const groups = stages.map((stage) => ({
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
            <section key={stage} aria-labelledby={`${headingId}-${stage}`}>
              <h3 id={`${headingId}-${stage}`} className="el-roadmap-stage">
                {m[`roadmap_${stage}`]} <span className="el-roadmap-count">({items.length})</span>
              </h3>
              {items.length > 0 && (
                <ul className="el-list">
                  {items.map((item, index) => {
                    const votesId = `${headingId}-${stage}-${index}-votes`;
                    const pending = roadmap.pendingIds.has(item.id);
                    const href = publicHref(item.url);
                    return (
                      <li key={item.id} className="el-roadmap-item">
                        <button
                          type="button"
                          className="el-btn el-roadmap-vote"
                          data-variant="secondary"
                          aria-label={formatMessage(m.roadmapVote, { title: item.title })}
                          aria-describedby={votesId}
                          aria-pressed={item.viewerVoted}
                          aria-busy={pending || undefined}
                          disabled={
                            item.stage === "shipped" || pending || roadmap.status !== "ready"
                          }
                          onClick={() => void roadmap.vote(item.id, !item.viewerVoted)}
                        >
                          <span aria-hidden="true">↑</span>
                          <span aria-hidden="true">{item.votes}</span>
                          <span id={votesId} className="el-visually-hidden">
                            {formatMessage(m.roadmapVotes, { votes: item.votes })}
                          </span>
                        </button>
                        <div className="el-roadmap-content">
                          <h4 className="el-roadmap-title">{item.title}</h4>
                          <p className="el-roadmap-description">{item.description}</p>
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
