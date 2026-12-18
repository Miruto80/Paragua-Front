import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBed,
  faCalendarDays,
  faChartLine,
  faChartPie,
  faFilePdf,
  faMoneyBillWave,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import "../../assets/css/Admin.css";

const today = new Date();
const toDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

const reportSections = [
  { id: "reservations", label: "Reservas", icon: faCalendarDays },
  { id: "income", label: "Ingresos", icon: faMoneyBillWave },
  { id: "occupancy", label: "Ocupación", icon: faBed },
  { id: "clients", label: "Clientes", icon: faUsers },
];

const formatDate = (date) => {
  if (!date) return "Selecciona una fecha";
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
};

export default function Reports() {
  const [startDate, setStartDate] = useState(toDateInput(firstDayOfMonth));
  const [endDate, setEndDate] = useState(toDateInput(today));
  const [selectedSections, setSelectedSections] = useState(
    reportSections.map(({ id }) => id),
  );
  const invalidDateRange = startDate && endDate && startDate > endDate;

  const toggleSection = (sectionId) => {
    setSelectedSections((sections) =>
      sections.includes(sectionId)
        ? sections.filter((section) => section !== sectionId)
        : [...sections, sectionId],
    );
  };

  return (
    <main className="dashboard-container">
      <div className="dashboard-content">
        <header className="dashboard-view-header">
          <div>
            <p className="dashboard-view-eyebrow">Análisis del hotel</p>
            <h1 className="admin-page-title">
              <FontAwesomeIcon
                icon={faChartLine}
                className="admin-page-title__icon"
                aria-hidden="true"
              />
              Reportes estadísticos
            </h1>
            <p className="dashboard-view-rate">
              Diseña un informe PDF y elige el periodo que quieres consultar.
            </p>
          </div>
        </header>

        <div className="container-fluid px-3 px-lg-4 pt-4 pb-5">
          <div className="row g-4 align-items-start">
            <div className="col-12 col-xl-7">
              <section className="card border-0 shadow-sm">
                <div className="card-body p-4 p-lg-5">
                  <div className="d-flex align-items-start gap-3 mb-4">
                    <span
                      className="d-grid rounded-3 text-danger flex-shrink-0"
                      style={{
                        width: "3rem",
                        height: "3rem",
                        placeItems: "center",
                        backgroundColor: "#f9eeeb",
                      }}
                    >
                      <FontAwesomeIcon icon={faFilePdf} />
                    </span>
                    <div>
                      <h2 className="h5 fw-bold mb-1">Configurar reporte</h2>
                      <p className="text-secondary small mb-0">
                        Define un rango de fechas y selecciona la información que incluirá.
                      </p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-semibold" htmlFor="report-start-date">
                      Periodo del reporte
                    </label>
                    <div className="row g-3">
                      <div className="col-sm-6">
                        <label className="form-label small text-secondary" htmlFor="report-start-date">
                          Desde
                        </label>
                        <input
                          id="report-start-date"
                          className="form-control"
                          type="date"
                          value={startDate}
                          max={endDate || undefined}
                          onChange={(event) => setStartDate(event.target.value)}
                        />
                      </div>
                      <div className="col-sm-6">
                        <label className="form-label small text-secondary" htmlFor="report-end-date">
                          Hasta
                        </label>
                        <input
                          id="report-end-date"
                          className="form-control"
                          type="date"
                          value={endDate}
                          min={startDate || undefined}
                          onChange={(event) => setEndDate(event.target.value)}
                        />
                      </div>
                    </div>
                    {invalidDateRange && (
                      <p className="text-danger small mt-2 mb-0" role="alert">
                        La fecha inicial debe ser anterior a la fecha final.
                      </p>
                    )}
                  </div>

                  <fieldset className="mb-4">
                    <legend className="form-label fw-semibold mb-3">
                      Secciones del informe
                    </legend>
                    <div className="row g-2">
                      {reportSections.map((section) => {
                        const checked = selectedSections.includes(section.id);
                        return (
                          <div className="col-6" key={section.id}>
                            <label
                              className={`d-flex align-items-center gap-2 rounded-3 border p-3 h-100 ${
                                checked ? "border-danger bg-light" : "border-light-subtle"
                              }`}
                              htmlFor={`report-section-${section.id}`}
                              style={{ cursor: "pointer" }}
                            >
                              <input
                                id={`report-section-${section.id}`}
                                className="form-check-input m-0"
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSection(section.id)}
                              />
                              <FontAwesomeIcon
                                icon={section.icon}
                                className={checked ? "text-danger" : "text-secondary"}
                                aria-hidden="true"
                              />
                              <span className="small fw-semibold">{section.label}</span>
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 border-top pt-4">
                    <p className="small text-secondary mb-0">
                      La generación del PDF estará disponible próximamente.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary px-4"
                      disabled={invalidDateRange || selectedSections.length === 0}
                      title="La generación del PDF estará disponible próximamente"
                    >
                      <FontAwesomeIcon icon={faFilePdf} className="me-2" />
                      Generar PDF
                    </button>
                  </div>
                </div>
              </section>
            </div>

            <div className="col-12 col-xl-5">
              <section className="card border-0 shadow-sm overflow-hidden">
                <div
                  className="card-header border-0 text-white px-4 py-3"
                  style={{ backgroundColor: "#903c32" }}
                >
                  <div className="d-flex align-items-center gap-2">
                    <FontAwesomeIcon icon={faChartPie} aria-hidden="true" />
                    <h2 className="h6 fw-bold mb-0">Vista previa del informe</h2>
                  </div>
                </div>
                <div className="card-body p-4">
                  <div className="border rounded-3 p-3 p-md-4 bg-white">
                    <div className="d-flex justify-content-between align-items-start gap-3 border-bottom pb-3">
                      <div>
                        <p className="text-uppercase text-secondary fw-bold mb-1" style={{ fontSize: "0.68rem" }}>
                          Hotel La Paragua
                        </p>
                        <h3 className="h5 fw-bold mb-1">Reporte estadístico</h3>
                        <p className="small text-secondary mb-0">Resumen de operaciones</p>
                      </div>
                      <span className="badge text-bg-danger">PDF</span>
                    </div>

                    <div className="py-3 border-bottom">
                      <p className="small text-secondary mb-1">Periodo seleccionado</p>
                      <p className="fw-semibold mb-0">
                        {formatDate(startDate)} — {formatDate(endDate)}
                      </p>
                    </div>

                    <div className="pt-3">
                      <p className="small text-secondary mb-2">El informe incluirá</p>
                      {selectedSections.length ? (
                        <ul className="list-unstyled d-grid gap-2 mb-0">
                          {reportSections
                            .filter(({ id }) => selectedSections.includes(id))
                            .map((section) => (
                              <li className="d-flex align-items-center gap-2 small" key={section.id}>
                                <span className="text-success" aria-hidden="true">✓</span>
                                {section.label}
                              </li>
                            ))}
                        </ul>
                      ) : (
                        <p className="small text-secondary mb-0">
                          Selecciona al menos una sección para el informe.
                        </p>
                      )}
                    </div>

                    <div className="mt-4 rounded-3 p-3" style={{ backgroundColor: "#faf8f5" }}>
                      <p className="small fw-semibold mb-1">Rango de fechas</p>
                      <p className="small text-secondary mb-0">
                        Los datos se agruparán según el periodo elegido.
                      </p>
                    </div>
                  </div>
                  <p className="small text-secondary text-center mt-3 mb-0">
                    La vista previa se actualizará al conectar la generación de reportes.
                  </p>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
