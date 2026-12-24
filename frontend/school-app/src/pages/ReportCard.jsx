import { useQuery } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import Report from '../components/Report.jsx';
import { Button, Load, PageTitle } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useMe } from '../lib/session.jsx';

export default function ReportCard() {
  const { data: me } = useMe();
  const query = useQuery({ queryKey: ['report', me.id], queryFn: () => api.get(`/reports/${me.id}`) });
  return (
    <Load query={query}>
      {(data) => (
        <div className="mx-auto max-w-[780px]">
          <div className="print:hidden"><PageTitle title="Your report card" sub={data.status === 'approved' ? 'Approved and ready to share with your family' : 'Your teacher is still writing the comment'}><Button kind="ink" onClick={() => window.print()}><Printer className="size-[18px]" />Print or save as PDF</Button></PageTitle></div>
          <Report data={data} />
        </div>
      )}
    </Load>
  );
}
