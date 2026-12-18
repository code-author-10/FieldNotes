import React, { useState } from "react";
import {
  MapPin,
  Kanban,
  Plus,
  ClipboardList,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Lightbulb,
  Droplets,
  Route,
  Trash,
  Flag,
} from "lucide-react";
import {
  Shell,
  Header,
  Stat,
  Panel,
  Field,
  Select,
  Empty,
  Badge,
  Loading,
  useResource,
  humanDate,
} from "./shared.jsx";
const nav = [
  { label: "Issue board", icon: Kanban },
  { label: "New report", icon: Plus },
];
const statuses = ["Reported", "In progress", "Resolved"];
const categories = ["Roads", "Water", "Waste", "Lighting", "Other"];
const icons = {
  Roads: Route,
  Water: Droplets,
  Waste: Trash,
  Lighting: Lightbulb,
  Other: Flag,
};
const initial = {
  title: "",
  area: "",
  category: "Roads",
  priority: "Medium",
  description: "",
};
export default function App() {
  const [page, setPage] = useState("Issue board"),
    [category, setCategory] = useState("All"),
    [search, setSearch] = useState(""),
    [form, setForm] = useState(initial);
  const r = useResource("/reports"),
    d = r.data;
  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = async (e) => {
    e.preventDefault();
    if (await r.mutate("/reports", "POST", form)) {
      setForm(initial);
      setPage("Issue board");
    }
  };
  const filtered =
    d?.reports.filter(
      (x) =>
        (category === "All" || x.category === category) &&
        [x.title, x.area, x.description]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()),
    ) || [];
  return (
    <Shell
      brand="FieldNotes"
      tagline="Community issue tracker"
      Icon={MapPin}
      nav={nav}
      active={page}
      onNavigate={setPage}
      {...r}
      onReload={r.load}
    >
      {!d ? (
        r.loading ? (
          <Loading />
        ) : (
          <Empty text="Unable to load the workspace. Check the API and use the reload button." />
        )
      ) : (
        <>
          <Header
            title={page === "Issue board" ? "Issue board" : "New report"}
            description={
              page === "Issue board" ? "Issues grouped by current status." : ""
            }
          >
            {page === "Issue board" && (
              <button className="primary" onClick={() => setPage("New report")}>
                <Plus size={17} /> New report
              </button>
            )}
          </Header>
          <div className="stats">
            <Stat
              label="Open issues"
              value={d.total - d.resolved}
              icon={ClipboardList}
              note="Reported + in progress"
            />
            <Stat
              label="High priority"
              value={d.high}
              icon={AlertTriangle}
              note="Unresolved"
            />
            <Stat
              label="Resolved"
              value={d.resolved}
              icon={CheckCircle2}
              note={
                d.total
                  ? Math.round((d.resolved / d.total) * 100) + "% of issues"
                  : "No issues yet"
              }
            />
          </div>
          {page === "Issue board" ? (
            <>
              <div className="controls">
                <Field
                  label="Search reports"
                  placeholder="Search title or neighborhood"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <Select
                  label="Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {["All", ...categories].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div className="kanban">
                {statuses.map((s) => (
                  <section className="kanban-lane" key={s}>
                    <div className="lane-head">
                      <span
                        className={
                          "lane-dot " + s.replace(" ", "-").toLowerCase()
                        }
                      />
                      <h2>{s}</h2>
                      <Badge>
                        {filtered.filter((x) => x.status === s).length}
                      </Badge>
                    </div>
                    {filtered
                      .filter((x) => x.status === s)
                      .map((x) => {
                        const Icon = icons[x.category];
                        return (
                          <article className="issue" key={x.id}>
                            <div className="spread">
                              <div className="issue-icon">
                                <Icon size={19} />
                              </div>
                              <Badge
                                tone={
                                  x.priority === "High"
                                    ? "bad"
                                    : x.priority === "Medium"
                                      ? "warn"
                                      : "good"
                                }
                              >
                                {x.priority}
                              </Badge>
                            </div>
                            <h3>{x.title}</h3>
                            <div className="flex small muted">
                              <MapPin size={14} />
                              {x.area}
                            </div>
                            <p className="detail">{x.description}</p>
                            <div className="spread small muted">
                              <span>{x.category}</span>
                              <span>{humanDate(x.created)}</span>
                            </div>
                            <div className="issue-controls">
                              <label>
                                <span className="small muted">Move to</span>
                                <select
                                  aria-label={"Change status of " + x.title}
                                  value={x.status}
                                  onChange={(e) =>
                                    r.mutate("/reports/" + x.id, "PATCH", {
                                      status: e.target.value,
                                    })
                                  }
                                >
                                  {statuses.map((v) => (
                                    <option key={v}>{v}</option>
                                  ))}
                                </select>
                              </label>
                              <button
                                className="iconbutton"
                                aria-label={"Delete " + x.title}
                                onClick={() => {
                                  if (window.confirm("Delete this report?"))
                                    r.mutate("/reports/" + x.id, "DELETE");
                                }}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    {!filtered.some((x) => x.status === s) && (
                      <Empty text="No matching issues" />
                    )}
                  </section>
                ))}
              </div>
            </>
          ) : (
            <div className="columns">
              <Panel title="Report details">
                <form className="form" onSubmit={submit}>
                  <Field
                    label="Issue title"
                    required
                    minLength={3}
                    maxLength={100}
                    value={form.title}
                    onChange={(e) => change("title", e.target.value)}
                  />
                  <Field
                    label="Area or landmark"
                    required
                    minLength={2}
                    maxLength={80}
                    value={form.area}
                    onChange={(e) => change("area", e.target.value)}
                  />
                  <div className="form-grid">
                    <Select
                      label="Category"
                      value={form.category}
                      onChange={(e) => change("category", e.target.value)}
                    >
                      {categories.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </Select>
                    <Select
                      label="Priority"
                      value={form.priority}
                      onChange={(e) => change("priority", e.target.value)}
                    >
                      {["Low", "Medium", "High"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </Select>
                  </div>
                  <label>
                    Description
                    <textarea
                      required
                      minLength={5}
                      maxLength={800}
                      value={form.description}
                      onChange={(e) => change("description", e.target.value)}
                    />
                  </label>
                  <button className="primary">
                    <Plus size={16} /> Submit report
                  </button>
                </form>
              </Panel>
              <Panel title="Writing a useful report">
                <div className="stack detail">
                  <p>Give a specific location or nearby landmark.</p>
                  <p>
                    Describe the observable problem, rather than assumptions
                    about its cause.
                  </p>
                  <p>
                    Choose high priority for issues needing prompt attention.
                  </p>
                  <div className="callout">
                    <strong>Local reports only</strong>
                    <p>
                      Reports are stored locally and are not submitted to any
                      public authority.
                    </p>
                  </div>
                </div>
              </Panel>
            </div>
          )}
        </>
      )}
    </Shell>
  );
}
