export default function HomePage() {
  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: "2rem" }}>
      <h1>🧮 OptiPlan</h1>
      <p>
        Optimización de Producción con Programación Lineal (Método Simplex).
      </p>

      <section style={{ marginTop: "2rem" }}>
        <h2>Endpoints disponibles</h2>
        <ul>
          <li>
            <code>GET /api/models</code> — Lista todos los modelos
          </li>
          <li>
            <code>POST /api/models</code> — Crea un modelo completo
          </li>
          <li>
            <code>POST /api/models/[id]/solve</code> — Resuelve el plan
            óptimo
          </li>
          <li>
            <code>POST /api/models/[id]/compare</code> — Compara plan óptimo
            vs. manual
          </li>
        </ul>
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Ejemplo de payload para crear un modelo</h2>
        <pre
          style={{
            background: "#f4f4f4",
            padding: "1rem",
            borderRadius: 8,
            overflowX: "auto",
          }}
        >
          {JSON.stringify(
            {
              name: "Mesas y Sillas",
              products: [
                { name: "Mesa", profitPerUnit: 5 },
                { name: "Silla", profitPerUnit: 3 },
              ],
              resources: [
                { name: "Horas de trabajo", unit: "horas", availableQuantity: 40 },
                { name: "Materiales", unit: "unidades", availableQuantity: 50 },
              ],
              consumptions: [
                { productIndex: 0, resourceIndex: 0, consumptionPerUnit: 1 },
                { productIndex: 1, resourceIndex: 0, consumptionPerUnit: 2 },
                { productIndex: 0, resourceIndex: 1, consumptionPerUnit: 2 },
                { productIndex: 1, resourceIndex: 1, consumptionPerUnit: 1 },
              ],
            },
            null,
            2
          )}
        </pre>
      </section>
    </main>
  );
}
