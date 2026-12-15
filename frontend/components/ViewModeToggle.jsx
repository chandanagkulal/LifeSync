import { LayoutGrid, Table2 } from 'lucide-react'

function ViewModeToggle({ value, onChange, label = 'View mode' }) {
  return (
    <div className="record-view-toggle" role="group" aria-label={label}>
      <button
        type="button"
        className={value === 'cards' ? 'active' : ''}
        aria-pressed={value === 'cards'}
        onClick={() => onChange('cards')}
      >
        <LayoutGrid size={15} />
        <span>Cards</span>
      </button>
      <button
        type="button"
        className={value === 'table' ? 'active' : ''}
        aria-pressed={value === 'table'}
        onClick={() => onChange('table')}
      >
        <Table2 size={15} />
        <span>Table</span>
      </button>
    </div>
  )
}

export default ViewModeToggle
