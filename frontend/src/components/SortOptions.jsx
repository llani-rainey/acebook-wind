function SortOptions(props) {
  return (
    <select
      value={props.value}
      onChange={(event) => props.onChange(event.target.value)}
    >
      <option value="newest">Newest first</option>
      <option value="oldest">Oldest first</option>
      <option value="liked">Most liked</option>
    </select>
  );
}

export default SortOptions;