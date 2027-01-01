import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { JOIN_DOMAIN } from '@/api/joinRequests';
import { useAppSettings } from '@/components/shared/AppSettingsContext';
import { Button } from '@/components/ui/button';
import { qrCodeDataUrl } from '@/lib/qr';
import { getAppUrl } from '@/utils';

/** A sign to hang up: the "Scan to join" QR code with instructions. */
export default function PrintJoinSign() {
  const navigate = useNavigate();
  const { appSettings } = useAppSettings();
  const logo = appSettings.printLogoUrl || appSettings.logoUrl;
  const link = getAppUrl('Join');
  return (
    <div className="h-full overflow-y-auto bg-white text-black print:h-auto print:overflow-visible">
      <style>{'@media print { @page { margin: 0.5in; } .no-print { display: none !important; } }'}</style>
      <div className="no-print flex justify-between p-4">
        <Button variant="outline" onClick={() => navigate(-1)}><ArrowLeft className="w-4 h-4 mr-2" /> Back</Button>
        <Button onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" /> Print</Button>
      </div>
      <div className="mx-auto max-w-2xl px-6 py-8 text-center">
        {logo && <img src={logo} alt="" className="mx-auto mb-4 h-24 max-w-full object-contain" />}
        <p className="text-2xl font-semibold">{appSettings.appName}</p>
        <h1 className="mt-4 text-5xl font-bold">Scan to join</h1>
        <img src={qrCodeDataUrl(link)} alt="QR code that opens the page to ask for an account" className="mx-auto my-6 w-80 max-w-full" />
        <ol className="mx-auto max-w-md list-decimal space-y-2 pl-6 text-left text-xl">
          <li>Point your phone&apos;s camera at the code and open the link.</li>
          <li>Enter your @{JOIN_DOMAIN} email and your first name.</li>
          <li>Once you&apos;re approved, you&apos;ll get an email with a link to create your account.</li>
        </ol>
        <p className="mt-8 break-all text-sm">{link}</p>
      </div>
    </div>
  );
}
