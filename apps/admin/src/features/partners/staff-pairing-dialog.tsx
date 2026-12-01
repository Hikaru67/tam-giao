import { useMemo } from 'react';
import { formatStaffPairingCode, type AdminPartnerStaff } from '@tamgiao/contracts/billing';
import { Button, Modal } from '@tamgiao/ui-web';
import { PARTNERS_COPY } from './copy';
import { buildQrSvgPath } from './staff-pairing-qr';

export interface StaffPairingDialogProps {
  readonly open: boolean;
  readonly staff: AdminPartnerStaff;
  readonly onClose: () => void;
}

export function StaffPairingDialog({ open, staff, onClose }: StaffPairingDialogProps) {
  const qr = useMemo(
    () => (open ? buildQrSvgPath(formatStaffPairingCode(staff.id)) : null),
    [open, staff.id],
  );

  return (
    <Modal open={open} onClose={onClose} title={PARTNERS_COPY.staff.pairingTitle}>
      <div className="flex flex-col gap-space-md">
        <p className="text-title-md font-semibold text-on-surface text-center">{staff.name}</p>

        {qr ? (
          <div className="flex justify-center">
            <div className="p-space-sm rounded-lg bg-surface-container-lowest border border-surface-container-high">
              <svg
                width={240}
                height={240}
                viewBox={`0 0 ${qr.size} ${qr.size}`}
                role="img"
                aria-label={PARTNERS_COPY.staff.pairingQrLabel(staff.name)}
                shapeRendering="crispEdges"
                className="w-[240px] h-[240px] block bg-surface-container-lowest text-on-surface"
              >
                <rect width={qr.size} height={qr.size} className="fill-surface-container-lowest" />
                <path d={qr.d} fill="currentColor" />
              </svg>
            </div>
          </div>
        ) : null}

        <ol className="list-decimal list-inside flex flex-col gap-space-xs text-body-sm text-on-surface">
          {PARTNERS_COPY.staff.pairingSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <p className="text-body-sm text-secondary">{PARTNERS_COPY.staff.pairingNote}</p>

        <div className="flex justify-end pt-space-xs border-t border-surface-container-high">
          <Button type="button" variant="primary" onClick={onClose}>
            {PARTNERS_COPY.staff.pairingClose}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
