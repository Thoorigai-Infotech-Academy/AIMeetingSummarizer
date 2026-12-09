import { useCallback, useEffect, useState } from "react";
import { CheckSquare, Plus, Search, Trash2 } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import Badge from "@/components/common/Badge";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ErrorBanner from "@/components/common/ErrorBanner";
import EmptyState from "@/components/common/EmptyState";
import { actionItemsService } from "@/services/actionItemsService";
import { useToast } from "@/context/ToastContext";

export default function ActionItemsPage() {
  const { addToast } = useToast();
  const [items, setItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState("medium");
  const [deadline, setDeadline] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await actionItemsService.list();
      setItems(Array.isArray(res) ? res : res?.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const created = await actionItemsService.create({
        title: title.trim(),
        description: description.trim(),
        assignee: assignee.trim() || "Unassigned",
        priority,
        deadline: deadline || null,
        completed: false,
      });
      setItems((prev) => [created, ...prev]);
      setTitle("");
      setDescription("");
      setAssignee("");
      setDeadline("");
      addToast("Action item added", "success");
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  const handleToggleComplete = async (item) => {
    const nextCompleted = !item.completed;
    try {
      await actionItemsService.update(item.id, { completed: nextCompleted });
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, completed: nextCompleted } : x)));
      addToast(nextCompleted ? "Task marked completed" : "Task reopened", "info");
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  const handleDelete = async (id) => {
    try {
      await actionItemsService.remove(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
      addToast("Action item removed", "info");
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  const filtered = items.filter((item) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "pending" && !item.completed) ||
      (statusFilter === "completed" && item.completed);
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.title?.toLowerCase().includes(q) ||
      item.assignee?.toLowerCase().includes(q) ||
      item.description?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Action Items</h1>
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          Track assigned tasks, priorities, deadlines, and completion status.
        </p>
      </div>

      <GlassCard>
        <form onSubmit={handleAddTask} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.75rem", alignItems: "end" }}>
          <label style={{ display: "grid", gap: 4, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            <span>Task Title *</span>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Follow up on API schema" className="mm-input" style={{ height: 40 }} />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            <span>Assigned To</span>
            <input type="text" value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="Teammate name" className="mm-input" style={{ height: 40 }} />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            <span>Priority</span>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="mm-input" style={{ height: 40 }}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            <span>Deadline</span>
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="mm-input" style={{ height: 40 }} />
          </label>
          <MagneticButton type="submit" variant="primary" style={{ height: 40 }}>
            <Plus size={15} />
            <span>Add Task</span>
          </MagneticButton>
          <label style={{ gridColumn: "1 / -1", display: "grid", gap: 4, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            <span>Description</span>
            <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional context or acceptance notes" className="mm-input" style={{ height: 38 }} />
          </label>
        </form>
      </GlassCard>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.45rem" }}>
          {[
            { id: "all", label: "All" },
            { id: "pending", label: "Pending" },
            { id: "completed", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={statusFilter === tab.id ? "mm-btn-primary" : "mm-btn-ghost"}
              style={{ height: 35, fontSize: "0.82rem" }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ position: "relative", minWidth: 230 }}>
          <Search size={14} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="mm-input"
            style={{ height: 36, paddingLeft: "2.1rem", fontSize: "0.84rem" }}
          />
        </div>
      </div>

      {error ? <ErrorBanner message={error} onRetry={loadItems} /> : null}

      {loading ? (
        <LoadingSpinner label="Loading action items..." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={CheckSquare} title="No action items found" description="Create a task above or sync action items from FastAPI." />
      ) : (
        <div style={{ display: "grid", gap: "0.65rem" }}>
          {filtered.map((item) => (
            <GlassCard key={item.id} style={{ padding: "0.9rem 1.1rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", flex: 1, minWidth: 220 }}>
                <input
                  type="checkbox"
                  checked={Boolean(item.completed)}
                  onChange={() => handleToggleComplete(item)}
                  style={{ width: 18, height: 18, marginTop: 3, cursor: "pointer" }}
                />
                <div>
                  <strong style={{ textDecoration: item.completed ? "line-through" : "none", opacity: item.completed ? 0.65 : 1 }}>
                    {item.title}
                  </strong>
                  {item.description ? (
                    <p style={{ margin: "0.2rem 0 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>{item.description}</p>
                  ) : null}
                  <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.35rem", fontSize: "0.76rem", color: "var(--text-muted)" }}>
                    <span>Assignee: {item.assignee || "Unassigned"}</span>
                    {item.deadline ? <span>Due: {item.deadline}</span> : null}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                <Badge tone={item.priority === "high" ? "danger" : item.priority === "low" ? "info" : "warning"}>
                  {item.priority || "medium"}
                </Badge>
                <button
                  type="button"
                  aria-label={`Delete ${item.title}`}
                  onClick={() => handleDelete(item.id)}
                  style={{ background: "transparent", border: "none", color: "#f87171", cursor: "pointer", padding: 6 }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
