export default function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPage,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPage: (page: number) => void;
}) {
  if (!totalItems) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(totalItems, page * pageSize);
  const pages = Math.max(1, totalPages);
  return (
    <div className='pagination'>
      <span className='pagination-info'>
        Showing {from}–{to} of {totalItems}
      </span>
      <div className='pagination-buttons'>
        <button type='button' className='btn btn-ghost' disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <span className='pagination-page'>
          Page {Math.min(page, pages)} of {pages}
        </span>
        <button type='button' className='btn btn-ghost' disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
