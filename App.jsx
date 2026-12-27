import { useMemo, useState } from "react";
import axios from "axios";

const START_USERS = ["Alice", "Bob", "Charlie", "David", "Eve"];
const START_CONNECTIONS = [
  ["Alice", "Bob"],
  ["Bob", "Charlie"],
  ["Charlie", "Alice"],
  ["Charlie", "David"],
  ["David", "Bob"],
  ["Eve", "Alice"],
];

export default function App() {
  const [users, setUsers] = useState(START_USERS);
  const [connections, setConnections] = useState(START_CONNECTIONS);
  const [newUser, setNewUser] = useState("");
  const [follower, setFollower] = useState("Alice");
  const [followed, setFollowed] = useState("Bob");
  const [ranking, setRanking] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [analyzed, setAnalyzed] = useState(false);

  const maxScore = useMemo(
    () => Math.max(0, ...ranking.map((person) => person.score)),
    [ranking]
  );

  function addUser(event) {
    event.preventDefault();
    const name = newUser.trim();
    if (!name) return;
    if (users.some((user) => user.toLowerCase() === name.toLowerCase())) {
      setError("That user already exists.");
      return;
    }
    setUsers((current) => [...current, name]);
    setFollower(name);
    setFollowed(users[0] || "");
    setNewUser("");
    setError("");
    setAnalyzed(false);
  }

  function addConnection(event) {
    event.preventDefault();
    if (!follower || !followed) return;
    if (follower === followed) {
      setError("Choose two different users for a connection.");
      return;
    }
    if (connections.some(([a, b]) => a === follower && b === followed)) {
      setError("That connection already exists.");
      return;
    }
    setConnections((current) => [...current, [follower, followed]]);
    setError("");
    setAnalyzed(false);
  }

  function removeUser(name) {
    setUsers((current) => current.filter((user) => user !== name));
    setConnections((current) =>
      current.filter(([a, b]) => a !== name && b !== name)
    );
    setRanking([]);
    setAnalyzed(false);
    setFollower((current) => current === name ? users.find((u) => u !== name) || "" : current);
    setFollowed((current) => current === name ? users.find((u) => u !== name) || "" : current);
  }

  function removeConnection(index) {
    setConnections((current) => current.filter((_, i) => i !== index));
    setAnalyzed(false);
  }

  async function analyzeNetwork() {
    setLoading(true);
    setError("");
    try {
      const response = await axios.post("http://127.0.0.1:5000/analyze", {
        users,
        connections,
      });
      setRanking(response.data.ranking);
      setAnalyzed(true);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Could not reach the Python backend. Make sure Flask is running on port 5000."
      );
      setRanking([]);
      setAnalyzed(false);
    } finally {
      setLoading(false);
    }
  }

  function resetNetwork() {
    setUsers(START_USERS);
    setConnections(START_CONNECTIONS);
    setFollower("Alice");
    setFollowed("Bob");
    setRanking([]);
    setError("");
    setAnalyzed(false);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">λ</span> EigenRank</a>
        <span className="status"><span className="status-dot" /> Network analysis workspace</span>
      </header>

      <section className="hero">
        <div className="eyebrow">MODULE 06 · EIGENVALUES & EIGENVECTORS</div>
        <h1>Discover who moves<br /><span>your network.</span></h1>
        <p className="hero-copy">
          Map social connections and identify influential people using
          eigenvector centrality.
        </p>
        <button className="primary-button hero-button" onClick={analyzeNetwork} disabled={loading || users.length === 0}>
          {loading ? "Analyzing..." : "Analyze influence"} <span>↗</span>
        </button>
      </section>

      <section className="stats-grid">
        <Stat label="TOTAL USERS" value={users.length} icon="◎" />
        <Stat label="CONNECTIONS" value={connections.length} icon="⌘" />
        <Stat label="RANKED USERS" value={analyzed ? ranking.length : "—"} icon="↗" />
      </section>

      {error && <div className="error-banner" role="alert">{error}</div>}

      <section className="workspace-grid">
        <div className="panel">
          <div className="panel-heading">
            <div><div className="eyebrow">01 / PEOPLE</div><h2>Network users</h2></div>
            <span className="count-pill">{users.length} users</span>
          </div>
          <form className="inline-form" onSubmit={addUser}>
            <input value={newUser} onChange={(e) => setNewUser(e.target.value)} placeholder="Enter a person's name" aria-label="New user name" />
            <button className="secondary-button" type="submit">Add user</button>
          </form>
          <div className="user-list">
            {users.length === 0 && <p className="muted">No users yet. Add someone to begin.</p>}
            {users.map((user, index) => (
              <div className="user-row" key={user}>
                <div className="avatar">{user.charAt(0).toUpperCase()}</div>
                <span>{user}</span>
                <button className="icon-button" onClick={() => removeUser(user)} title={`Remove ${user}`} aria-label={`Remove ${user}`}>×</button>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div><div className="eyebrow">02 / RELATIONSHIPS</div><h2>Build connections</h2></div>
            <span className="count-pill">{connections.length} links</span>
          </div>
          <p className="helper-text">A → B means <strong>A follows B</strong>.</p>
          <form className="connection-form" onSubmit={addConnection}>
            <label>Follower
              <select value={follower} onChange={(e) => setFollower(e.target.value)} disabled={users.length < 2}>
                {users.map((user) => <option key={user} value={user}>{user}</option>)}
              </select>
            </label>
            <span className="arrow">→</span>
            <label>Follows
              <select value={followed} onChange={(e) => setFollowed(e.target.value)} disabled={users.length < 2}>
                {users.map((user) => <option key={user} value={user}>{user}</option>)}
              </select>
            </label>
            <button className="secondary-button add-link" type="submit" disabled={users.length < 2}>Add link</button>
          </form>
          <div className="connection-list">
            {connections.length === 0 && <p className="muted">No connections added yet.</p>}
            {connections.map(([from, to], index) => (
              <div className="connection-row" key={`${from}-${to}-${index}`}>
                <span>{from}</span><span className="connection-arrow">→</span><span>{to}</span>
                <button className="icon-button" onClick={() => removeConnection(index)} aria-label="Remove connection">×</button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="panel results-panel">
        <div className="panel-heading results-heading">
          <div><div className="eyebrow">03 / ANALYSIS</div><h2>Influence leaderboard</h2></div>
          <button className="text-button" onClick={resetNetwork}>↺ Reset sample</button>
        </div>
        {!analyzed ? (
          <div className="empty-state">
            <div className="empty-icon">⌁</div>
            <h3>Your rankings will appear here</h3>
            <p>Add users and connections, then select <strong>Analyze influence</strong>.</p>
          </div>
        ) : ranking.length === 0 ? (
          <div className="empty-state"><h3>No users to rank</h3><p>Add users to your network and analyze again.</p></div>
        ) : (
          <div className="ranking-list">
            {ranking.map((person, index) => (
              <div className="ranking-row" key={person.name}>
                <div className="rank-number">{String(index + 1).padStart(2, "0")}</div>
                <div className="rank-avatar">{person.name.charAt(0).toUpperCase()}</div>
                <div className="rank-person"><strong>{person.name}</strong><span>{index === 0 ? "Top influence score" : "Network member"}</span></div>
                <div className="score-track"><div className="score-fill" style={{ width: `${maxScore ? (person.score / maxScore) * 100 : 0}%` }} /></div>
                <strong className="score-value">{person.score.toFixed(4)}</strong>
              </div>
            ))}
          </div>
        )}
        {analyzed && <p className="method-note">Calculated with eigenvector centrality · Scores are normalized by the algorithm.</p>}
      </section>

      <footer>
        <span>EigenRank <span className="footer-dot">·</span> Academic project</span>
        <span>Powered by Python, Flask & React</span>
      </footer>
    </main>
  );
}

function Stat({ label, value, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div>
      <strong>{value}</strong>
    </div>
  );
}
