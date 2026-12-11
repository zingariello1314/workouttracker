/**
 * Point d'accès APE depuis Programme (§10) — même panneau, contexte éditeur.
 */

import React, { memo } from 'react';
import ApeProposalsPanel from '../tabs/TodayTab/components/ApeProposalsPanel.jsx';
import { getDateStr } from '../../utils/dateUtils';

function ApeProgramProposalsPanel() {
  return (
    <div className="ape-program-entry" data-ape-program-entry="true">
      <ApeProposalsPanel dateStr={getDateStr(new Date())} compact />
    </div>
  );
}

export default memo(ApeProgramProposalsPanel);
