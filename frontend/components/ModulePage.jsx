
function ModulePage({
  title,
  description,
  actionLabel,
  stats = [],
  columns = [],
  rows = [],
}) {
  return (
    <div className="module-page">

      {/* Page Header */}
      <div className="module-header">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>

        {actionLabel && (
          <button className="primary-button" type="button">
            + {actionLabel}
          </button>
        )}
      </div>

      {/* Statistics Cards */}
      {stats.length > 0 && (
        <div className="module-stats">
          {stats.map((stat) => (
            <div className="module-stat-card" key={stat.label}>
              <span>{stat.label}</span>
              <h2>{stat.value}</h2>
            </div>
          ))}
        </div>
      )}

      {/* Data Table */}
      <div className="module-table-card">
        <div className="module-table-heading">
          <h3>{title} Overview</h3>
          <span>{rows.length} records</span>
        </div>

        {rows.length > 0 ? (
          <div className="table-scroll">
            <table className="module-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column.key}>
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.id || index}>
                    {columns.map((column) => (
                      <td key={column.key}>
                        {column.key === 'status' ? (
                          <span
                            className={`status-label ${
                              String(row[column.key])
                                .toLowerCase()
                                .replaceAll(' ', '-')
                            }`}
                          >
                            {row[column.key]}
                          </span>
                        ) : (
                          row[column.key]
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-message">
            No records available yet.
          </p>
        )}
      </div>

    </div>
  )
}

export default ModulePage
