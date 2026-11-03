'use client';

// The agent surface for one Vault project: connect an agent, then check a
// snippet. The project page can embed this with a project id; /connect renders
// it from ?project=<id>.

import ConnectAgent from './ConnectAgent';
import CheckSnippet from './CheckSnippet';

export default function ProjectAgentPanel({ projectId }) {
  return (
    <>
      <ConnectAgent projectId={projectId} />
      <div className="ctx-grid">
        <CheckSnippet projectId={projectId} />
      </div>
    </>
  );
}
