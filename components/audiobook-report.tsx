import { audiobookUrl } from "@/lib/archive/audiobooks"
import type { AudiobookIssue } from "@/lib/news/audiobook-issues"
import { BookCover } from "./book-cover"

function publication(date: string) {
  const [year, month, day] = date.split("-").map(Number)
  return year + "年" + month + "月" + (day ? day + "日" : "")
}

export function AudiobookReport({ issue }: { issue: AudiobookIssue }) {
  return (
    <div className="book-report">
      <p>{issue.description}</p>
      {issue.books.map(book => (
        <section id={"book-" + book.id} key={book.id}>
          {book.available && <BookCover src={book.cover} />}
          <div>
            {book.published && <time dateTime={book.published}>原著出版　{publication(book.published)}</time>}
            <h2>{book.title}</h2>
            <div className="credits">
              <div>{/監修|（著）/.test(book.author) ? "" : "著　"}{book.author}</div>
              <div>朗読　{book.narrator}</div>
              <div>掲載時の価格　{book.price}</div>
            </div>
            {book.summary && <p>{book.summary}</p>}
            {book.available && (
              <a href={audiobookUrl(book.id)} target="_blank" rel="noopener noreferrer"
                aria-label={book.title + "をaudiobook.jpで見る（新しいタブ）"}>
                audiobook.jpで見る
              </a>
            )}
          </div>
        </section>
      ))}
      <a href="/archive#otobank-audiobook-audio">オーディオブックの制作作品を一覧で見る</a>
    </div>
  )
}
