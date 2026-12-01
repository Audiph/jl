import { cookies } from 'next/headers';

const VisitPage = async () => {
  const store = await cookies();
  return <p>{store.size}</p>;
};

export default VisitPage;
