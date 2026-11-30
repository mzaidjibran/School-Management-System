import { useState, useEffect } from "react";
import { getParentNotices } from "../../Api/Parent_Portal_Api.js";
import { Megaphone, Calendar, AlertCircle } from "lucide-react";

export default function ParentNotices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadNotices();
  }, []);

  const loadNotices = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getParentNotices();
      setNotices(res || []);
    } catch (err) {
      setError(err.message || "Failed to load school notices");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 bg-slate-200 rounded-2xl w-full" />
        <div className="h-40 bg-slate-200 rounded-2xl w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl text-center my-6">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-2" />
        <h3 className="font-bold text-base mb-1">Notice Board Error</h3>
        <p className="text-xs text-red-600 mb-4">{error}</p>
        <button
          onClick={loadNotices}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
          School Circulars &amp; Announcements
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Official notifications, PTM alerts, holiday calendars, and parent notices
        </p>
      </div>

      {notices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center text-slate-400 text-xs">
          <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          No parent announcements published at the moment.
        </div>
      ) : (
        <div className="space-y-4">
          {notices.map((n, i) => (
            <div
              key={n._id || i}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-slate-300 transition space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      n.priority === "urgent"
                        ? "bg-red-100 text-red-700 border border-red-200"
                        : n.priority === "important"
                        ? "bg-amber-100 text-amber-700 border border-amber-200"
                        : "bg-slate-100 text-slate-700 border border-slate-200"
                    }`}
                  >
                    {n.priority}
                  </span>
                  <span className="text-xs text-slate-400 flex items-center gap-1 font-medium">
                    <Calendar size={13} />
                    {new Date(n.publishDate || n.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>

                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  For: {n.targetAudience || "All"}
                </div>
              </div>

              <h3 className="text-base font-bold text-slate-900">{n.title}</h3>

              <div className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50/70 p-4 rounded-xl border border-slate-100">
                {n.content}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
