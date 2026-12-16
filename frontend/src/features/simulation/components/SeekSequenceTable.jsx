export function SeekSequenceTable({ result }) {
  return (
    <div className="table-wrap">
      <table>
        <caption>Service order: {result.serviceOrder.join(' → ')}</caption>
        <thead>
          <tr>
            <th>Order</th>
            <th>From</th>
            <th>To</th>
            <th>Distance</th>
            <th>Cumulative</th>
            <th>Type</th>
          </tr>
        </thead>
        <tbody>
          {result.steps.map((step) => (
            <tr key={step.order} className={step.type === 'return' ? 'return-row' : undefined}>
              <td>{step.order}</td>
              <td>{step.from}</td>
              <td>{step.to}</td>
              <td>{step.distance}</td>
              <td>{step.cumulative}</td>
              <td className={`type-${step.type}`}>{step.type}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
