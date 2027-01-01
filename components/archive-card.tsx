import { type ArchiveItem, archiveCardCategoryLabels } from "@/lib/archive"
import { ArchiveYouTubePreview } from "@/components/archive-youtube-preview"

const billing: Record<string, string[]> = {
  "kosai-hayashi-futaai": ["KOSAI", "HAYASHI"],
  "nishikawa-exercise": ["NISHIKAWA", "EXERCISE"],
  "lupinranger-patranger-ui": ["SEIYA", "MOTOKI"],
  "nogizaka46-rewind-ano-hi": ["NOGIZAKA", "46"],
}

export function ArchiveCard({
  work,
  position,
  total,
}: {
  work: ArchiveItem
  position: number
  total: number
}) {
  const video = work.links?.find((l) => l.platform === "youtube")
  return (
    <article className="release">
      <div className="archive-heading-row flex justify-between items-end">
        <div>
          <p>WORKS MEMORY</p>
          <h2 id={position === 1 ? "archive-heading" : undefined}>制作の記録</h2>
        </div>
        <a className="system-link" href={"/archive#" + work.id} aria-label={work.title + "の制作詳細を見る"}>
          VIEW WORK
        </a>
      </div>
      <div className="pressing">
        <div className="vinyl" aria-hidden="true" />
        {work.artworks?.map((a) => (
          <figure className="archive-artwork-tile" key={a.src}>
            <a className="archive-artwork-link" href={a.href} target="_blank" rel="noopener noreferrer">
              <img alt={a.alt} src={a.src} />
            </a>
            <figcaption>{a.label}</figcaption>
          </figure>
        ))}
        {video ? (
          <ArchiveYouTubePreview title={work.title} url={video.href} />
        ) : (
          work.artwork && <img src={work.artwork} alt={work.title} />
        )}
      </div>
      <div className="credits">
        <div className="session">
          <span>
            0{position} / 0{total}
          </span>
          <span>{work.year}</span>
        </div>
        <div className="billing" aria-hidden="true">
          {(billing[work.id] || ["USI", "WORKS"]).map((word) => (
            <b key={word}>{word}</b>
          ))}
        </div>
        <div className="nameplate">
          <h3 className="font-bold"><a href={"/archive#" + work.id}>{work.title}</a></h3>
          <p className="font-mono">{work.artist || work.client}</p>
          {(work.format || work.collectionTitle) && (
            <p>{[work.format, work.collectionTitle].filter(Boolean).join(" · ")}</p>
          )}
        </div>
        <div className="production">
          <ul>
            {work.categories.map((c) => (
              <li key={c}>{archiveCardCategoryLabels[c]}</li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  )
}
