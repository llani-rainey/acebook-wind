function SearchBar(props) {
  return (
    <input
      type="text"
      value={props.value}
      onChange={(event) => props.onChange(event.target.value)}
      placeholder="Search posts"
    />
  );
}

export default SearchBar;