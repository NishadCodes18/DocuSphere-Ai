import Link from "next/link";
import { IconArrowUp, IconFile, IconGithub, IconGlobe } from "../components/Icons";
import ThemeToggle from "../components/ThemeToggle";
import { AUTHOR, REPO_URL } from "../lib/site";

const FORMATS = ["PDF", "Word", "PowerPoint", "Markdown", "Plain text", "CSV", "Google Drive"];

const STEPS = [
  { title: "Add your sources", body: "Upload files of up to 20 MB, or paste a Google Drive link. Each file is split into overlapping passages and indexed." },
  { title: "Ask in plain words", body: "Each question runs a meaning search and a keyword search, then merges the results, so both paraphrases and exact terms are found." },
  { title: "Check the passage", body: "Every claim carries a number. Click it to read the original passage, along with the file and page it came from." },
];

const MORE = [
  { term: "Pick which files to search", desc: "Tick the files a question should draw on, or leave them all selected." },
  { term: "Summarize any file", desc: "Get a summary of a single file in one click, or browse its passages before you ask." },
  { term: "Export to Markdown", desc: "Save a conversation, with its sources, as a notes file." },
  { term: "Import from Google Drive", desc: "Paste a share link instead of downloading and uploading the file again." },
  { term: "Deleted after 24 hours", desc: "Uploaded files and chats are removed automatically." },
  { term: "No sign-up", desc: "Open it and start. Your chats stay in your browser, not on a server." },
];

const SPECS = [
  ["Parsing", "PDF, DOCX, PPTX, TXT, MD and CSV, split into 900-word passages with a 120-word overlap"],
  ["Meaning search", "text-embedding-3-small vectors in pgvector with an HNSW index"],
  ["Keyword search", "PostgreSQL full-text search over tsvector"],
  ["Ranking", "Reciprocal Rank Fusion of both result lists, k = 60"],
  ["Answers", "OpenRouter, OpenAI or Gemini, streamed word by word as they are written"],
  ["Stack", "Next.js, FastAPI and Neon Postgres"],
];

const FAQ = [
  { q: "What happens to my files?", a: "Uploaded files and their passages are deleted after 24 hours. Your chat history is stored only in your own browser." },
  { q: "Can it use information beyond my documents?", a: "By default it answers from your sources. Turn on Web in the message box to also check the live web; web sources are labeled W1, W2 and so on, so you can always tell them apart." },
  { q: "How is this different from pasting a file into a chatbot?", a: "It first searches the whole file for the relevant passages, answers only from those, and shows you each one. You can check every sentence rather than take it on trust." },
  { q: "Can I run it myself?", a: "Yes. Clone the repository, set DATABASE_URL to a Postgres database with pgvector and OPENROUTER_API_KEY for the model, then start the FastAPI back end and the Next.js front end. The README walks through each step." },
];

export default function Home() {
  return (
    <div className="landing">
      <header className="l-nav-wrap">
        <div className="l-nav">
          <Link href="/" className="wordmark">DocuSphere</Link>
          <nav aria-label="Main">
            <a href="#how" className="hide-md">How it works</a>
            <a href="#features" className="hide-md">Features</a>
            <a href="#tech" className="hide-md">Under the hood</a>
            <span className="l-nav-tools">
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="icon-btn" aria-label="GitHub repository" title="GitHub">
                <IconGithub size={18} />
              </a>
              <ThemeToggle />
            </span>
            <Link href="/chat" className="btn btn-primary">Open app</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="l-hero">
          <p className="l-kicker">Document Q&amp;A with sources</p>
          <h1>Ask your documents.<br />Check every answer.</h1>
          <p className="l-lede">
            DocuSphere reads your PDFs, notes and slides, answers in plain language, and shows the exact
            passage behind each sentence. Made for revision, research and viva prep.
          </p>
          <div className="l-cta">
            <Link href="/chat" className="btn btn-primary btn-lg">Start reading <span aria-hidden="true">→</span></Link>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-ghost btn-lg">
              <IconGithub /> View on GitHub
            </a>
          </div>
          <p className="l-note">No account needed · Files deleted after 24 hours</p>
        </section>

        <figure className="l-shot" aria-label="DocuSphere showing an answer with citations and the source passage open">
          <div className="shot" aria-hidden="true">
            <aside className="shot-side">
              <span className="shot-mark">DocuSphere</span>
              <span className="shot-label">Sources · 2</span>
              <span className="shot-doc is-on"><IconFile size={14} /> methods-chapter.pdf</span>
              <span className="shot-doc is-on"><IconFile size={14} /> lecture-07.pptx</span>
              <span className="shot-label">Chats</span>
              <span className="shot-chat is-active">Sample size and power</span>
              <span className="shot-chat">Key definitions</span>
            </aside>
            <div className="shot-main">
              <div className="shot-top">Both sources</div>
              <div className="shot-thread">
                <div className="spec-q">What does the paper say about sample size?</div>
                <div className="spec-a">
                  <p>
                    The study used <strong>412 participants</strong>, recruited over two semesters
                    <span className="cite-num">1</span>. The authors note this is below the size needed to detect
                    small effects<span className="cite-num is-active">2</span>, and suggest replication with a larger group
                    <span className="cite-num">3</span>.
                  </p>
                  <ol className="spec-src">
                    <li><span className="cite-num">1</span><span>methods-chapter.pdf</span><span>Page 14</span></li>
                    <li><span className="cite-num">2</span><span>methods-chapter.pdf</span><span>Page 31</span></li>
                    <li><span className="cite-num">3</span><span>lecture-07.pptx</span><span>Slide 9</span></li>
                  </ol>
                </div>
              </div>
              <div className="spec-composer">
                <span>Ask about your sources…</span>
                <span className="send"><IconArrowUp size={16} /></span>
              </div>
            </div>
            <aside className="shot-drawer">
              <span className="shot-label">Source 2</span>
              <span className="shot-file">methods-chapter.pdf · Page 31</span>
              <p>
                Power analysis indicated that detecting an effect of d = 0.2 would require roughly 780 participants.{" "}
                <mark>With 412, the study is adequately powered only for medium effects and above.</mark>{" "}
                Results for the smaller subscales should be read with this in mind.
              </p>
            </aside>
          </div>
          <figcaption>Click any number to read the passage it came from.</figcaption>
        </figure>

        <section className="l-formats" aria-label="Supported sources">
          <span>Works with</span>
          <ul>{FORMATS.map((f) => <li key={f}>{f}</li>)}</ul>
        </section>

        <section id="how" className="l-section">
          <header className="l-head">
            <p className="l-kicker">How it works</p>
            <h2>From file to checked answer in three steps.</h2>
          </header>
          <ol className="l-steps">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="l-step-n">{String(i + 1).padStart(2, "0")}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="features" className="l-section">
          <header className="l-head">
            <p className="l-kicker">Features</p>
            <h2>Built for studying, not just chatting.</h2>
          </header>

          <div className="l-row">
            <div className="l-row-copy">
              <h3>Practice questions from your own material</h3>
              <p>
                Choose a format (short answer, long answer, viva or multiple choice), the number of questions and,
                optionally, a topic. Every question comes with a model answer and the passage it is based on.
              </p>
            </div>
            <div className="l-card" aria-hidden="true">
              <div className="l-card-head"><span>Practice questions</span><span className="tag">Viva · 5</span></div>
              <p className="q">Q2. Why might the results for the smaller subscales be unreliable?</p>
              <p className="a">
                <strong>Model answer:</strong> the sample of 412 only gives enough power to detect medium or larger
                effects<span className="cite-num">2</span>.
              </p>
              <p className="q muted">Q3. What would a replication need to change?</p>
            </div>
          </div>

          <div className="l-row is-flipped">
            <div className="l-row-copy">
              <h3>Cross-check with the web, clearly labeled</h3>
              <p>
                Turn on Web to compare your material with current sources online. Web results are numbered W1, W2
                and link to the original page, so you always know which claims came from your own files.
              </p>
            </div>
            <div className="l-card" aria-hidden="true">
              <div className="l-card-head"><span>Answer</span><span className="chip is-on"><IconGlobe size={13} /> Web</span></div>
              <p className="a">
                The 0.2 threshold for a small effect follows Cohen&apos;s convention<span className="cite-num">2</span>
                <span className="cite-num web">W1</span>.
              </p>
              <ol className="spec-src">
                <li><span className="cite-num">2</span><span>methods-chapter.pdf</span><span>Page 31</span></li>
                <li><span className="cite-num web">W1</span><span>Effect size (Wikipedia)</span><span>web</span></li>
              </ol>
            </div>
          </div>

          <dl className="l-more">
            {MORE.map((f) => (
              <div key={f.term}>
                <dt>{f.term}</dt>
                <dd>{f.desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="tech" className="l-tech">
          <div className="l-tech-inner">
            <header className="l-head">
              <p className="l-kicker">Under the hood</p>
              <h2>Two searches, so the right passage turns up.</h2>
              <p className="l-head-sub">
                Meaning search on its own misses exact terms such as formulas and names. Keyword search on its own
                misses paraphrases. DocuSphere runs both and merges the rankings before the model sees a word.
              </p>
            </header>
            <ol className="l-pipe" aria-label="Retrieval pipeline">
              <li><span className="box">Your question</span></li>
              <li><span className="stack"><span className="box">Meaning search</span><span className="box">Keyword search</span></span></li>
              <li><span className="box">Rank fusion</span></li>
              <li><span className="box">Cited answer</span></li>
            </ol>
            <dl className="l-specs">
              {SPECS.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section className="l-section l-faq">
          <header className="l-head">
            <p className="l-kicker">Questions</p>
            <h2>Common questions</h2>
          </header>
          <div className="l-faq-list">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="l-section l-author">
          <div>
            <p className="l-kicker">About</p>
            <h2>Built by {AUTHOR.name}</h2>
            <p>
              DocuSphere is a personal project, designed and built from end to end. The full source code is on
              GitHub, where you can read it, run it yourself or report an issue.
            </p>
          </div>
          <div className="l-author-links">
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-ghost btn-lg">
              <IconGithub /> NishadCodes18/DocuSphere-Ai
            </a>
            <a href={AUTHOR.url} target="_blank" rel="noreferrer" className="link-btn">More from {AUTHOR.name} →</a>
          </div>
        </section>

        <section className="l-final">
          <h2>Upload a file and ask your first question.</h2>
          <Link href="/chat" className="btn btn-primary btn-lg">Open DocuSphere <span aria-hidden="true">→</span></Link>
        </section>
      </main>

      <footer className="l-foot">
        <div className="l-foot-brand">
          <span className="wordmark">DocuSphere</span>
          <p>Answers from your documents, with the passage to prove it.</p>
        </div>
        <nav aria-label="Footer">
          <div>
            <h3>Product</h3>
            <Link href="/chat">Open app</Link>
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
          </div>
          <div>
            <h3>Project</h3>
            <a href={REPO_URL} target="_blank" rel="noreferrer">Source code</a>
            <a href={`${REPO_URL}/issues`} target="_blank" rel="noreferrer">Report an issue</a>
            <a href={`${REPO_URL}#readme`} target="_blank" rel="noreferrer">Setup guide</a>
          </div>
          <div>
            <h3>Author</h3>
            <a href={AUTHOR.url} target="_blank" rel="noreferrer">{AUTHOR.name}</a>
          </div>
        </nav>
        <p className="l-copy">© {new Date().getFullYear()} {AUTHOR.name}. All rights reserved.</p>
      </footer>
    </div>
  );
}
