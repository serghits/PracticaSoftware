interface StatusBadgeProps {
  status: "optimal" | "infeasible" | "unbounded";
}

const statusColors: Record<StatusBadgeProps["status"], string> = {
  optimal: "#22c55e",
  infeasible: "#ef4444",
  unbounded: "#f59e0b",
};

const statusLabels: Record<StatusBadgeProps["status"], string> = {
  optimal: "Óptimo",
  infeasible: "Sin solución",
  unbounded: "No acotado",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "0.25rem 0.75rem",
        borderRadius: 9999,
        backgroundColor: statusColors[status],
        color: "#fff",
        fontWeight: 600,
        fontSize: "0.875rem",
      }}
    >
      {statusLabels[status]}
    </span>
  );
}
