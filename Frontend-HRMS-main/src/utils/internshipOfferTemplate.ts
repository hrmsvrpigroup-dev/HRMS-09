import {
  VRPI_LOGO_DATA_URI,
  VRPI_WATERMARK_DATA_URI,
  VRPI_SIGNATURE_DATA_URI,
  getOfferLetterStyles,
} from './offerLetterTemplate';

export const VRPI_LOCATIONS = {
  WANAPARTHY: 'Head Quarters: 2-27-163, Gandhi Nagar, Near Jammi Chettu, Wanaparthy, Telangana, India - 509103.',
  HYDERABAD: 'Branch Office: 8th Floor (B-Block), Meenakshi Tech Park, Phase-2, Gachibowli, Hyderabad, Telangana 500032, India.',
} as const;

export interface InternshipOfferData {
  candidateName: string;
  referenceNo: string;
  offerDate: string;
  officeLocation?: string;
  isUnpaid?: boolean;
  positionTitle: string;
  dateOfJoining: string;
  trainingPeriod: string;
  ojtStartDate: string;
  ojtEndDate: string;
  workingHours: string;
  paperConversion: string;
  stipend: string;
  incentives: string;
  ppoOffer: string;
}

export const DEFAULT_INTERNSHIP_DATA: Omit<InternshipOfferData, 'candidateName' | 'referenceNo' | 'offerDate'> = {
  officeLocation: VRPI_LOCATIONS.WANAPARTHY,
  positionTitle: 'Business Development Associate',
  dateOfJoining: '4 January 2027',
  trainingPeriod: '4 January 2027 to 13 January 2027 (Unpaid)',
  ojtStartDate: '14 January 2027 (Stipend cycle begins)',
  ojtEndDate: '13 July 2027',
  workingHours: '12:00 PM – 9:00 PM (Lunch Break: 2:00 PM – 3:00 PM; One Rotational Weekly Off)',
  paperConversion: '20',
  stipend: 'INR 18,000 Per month',
  incentives: 'Incentives: INR 18,000',
  ppoOffer: '6 LPA + up to 4 LPA (incentives), 100% Conversion',
};

function renderHeader(officeLocation?: string): string {
  const addr = officeLocation || VRPI_LOCATIONS.WANAPARTHY;
  return `
    <div class="letterhead-header">
      <div class="company-brand">
        <div class="company-name">VR PI TECH SOLUTIONS LLP</div>
        <div class="company-sub">
          ${addr}<br />
          Email: talentacquisition@vrpigroup.co.in | Phone: (+91) 879-094-6714 | Website: www.vrpigroup.co.in
        </div>
      </div>
      <img src="${VRPI_LOGO_DATA_URI}" class="company-logo" alt="VR PI Logo" />
    </div>
  `;
}

function renderFooterContact(): string {
  return `
    <div style="margin-top: 14px; text-align: right; font-size: 9.5pt; font-weight: 700; color: #1e293b; line-height: 1.45;">
      +91 8790946714<br />
      talentacquisition@vrpigroup.co.in<br />
      www.vrpigroup.co.in
    </div>
  `;
}

export function getInternshipOfferPageHtml(pageNum: number, d: InternshipOfferData): string {
  switch (pageNum) {
    case 1:
      return `
        ${renderHeader(d.officeLocation)}

        <div style="margin-bottom: 12px; font-size: 11pt; line-height: 1.5; color: #0f172a;">
          <div><strong>${d.offerDate}</strong></div>
          <div><strong>OL No: ${d.referenceNo}</strong></div>
        </div>

        <div style="margin-bottom: 10px; font-size: 11pt; font-weight: 700; color: #0f172a;">
          Dear ${d.candidateName},
        </div>

        <p style="margin: 0 0 12px 0; font-size: 10.5pt; line-height: 1.55; color: #1e293b;">
          We are thrilled to offer you an internship opportunity with <strong>VR PI Tech Solutions LLP</strong>. We believe this internship period will provide you with a rewarding experience and valuable exposure to the industry.
        </p>

        <p style="margin: 0 0 6px 0; font-size: 10.5pt; color: #1e293b;">
          Below are the key details of your internship:
        </p>

        <div style="font-size: 11.5pt; font-weight: 800; color: #0f172a; border-left: 4px solid #1e3a8a; padding-left: 8px; margin: 8px 0 10px 0; letter-spacing: 0.3px;">
          INTERNSHIP DETAILS
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 10pt; margin-bottom: 14px;">
          <tbody>
            <tr>
              <td style="width: 34%; padding: 6px 10px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; color: #0f172a;">Position / Title</td>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; font-weight: 700; color: #0f172a;">${d.positionTitle}</td>
            </tr>
            <tr>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; color: #0f172a;">Date of Joining</td>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; color: #1e293b;">${d.dateOfJoining}</td>
            </tr>
            <tr>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; color: #0f172a;">Training Period</td>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; color: #1e293b;">${d.trainingPeriod}</td>
            </tr>
            <tr>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; color: #0f172a;">OJT Start Date</td>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; color: #1e293b;">${d.ojtStartDate}</td>
            </tr>
            <tr>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; color: #0f172a;">OJT End Date</td>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; color: #1e293b;">${d.ojtEndDate}</td>
            </tr>
            <tr>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; color: #0f172a;">Working Hours</td>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; color: #1e293b;">${d.workingHours}</td>
            </tr>
            <tr>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; color: #0f172a;">Paper Conversion</td>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; color: #1e293b;">${d.paperConversion}</td>
            </tr>
            <tr>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; color: #0f172a;">Stipend</td>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; color: #1e293b;">${d.isUnpaid ? (d.stipend && d.stipend !== DEFAULT_INTERNSHIP_DATA.stipend ? d.stipend : 'Unpaid (No Stipend)') : d.stipend}</td>
            </tr>
            <tr>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; color: #0f172a;">Incentives</td>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; color: #1e293b;">${d.isUnpaid ? (d.incentives && d.incentives !== DEFAULT_INTERNSHIP_DATA.incentives ? d.incentives : 'N/A') : d.incentives}</td>
            </tr>
            <tr>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; color: #0f172a;">Pre-Placement Offer (PPO)</td>
              <td style="padding: 6px 10px; border: 1px solid #cbd5e1; color: #1e293b;">${d.ppoOffer}</td>
            </tr>
          </tbody>
        </table>

        <div style="font-size: 11.5pt; font-weight: 800; color: #0f172a; border-left: 4px solid #1e3a8a; padding-left: 8px; margin: 12px 0 8px 0; letter-spacing: 0.3px;">
          TERMS, EXPECTATIONS, AND CONDITIONS
        </div>

        <ul style="margin: 0; padding-left: 18px; font-size: 10pt; line-height: 1.55; color: #1e293b;">
          <li style="margin-bottom: 6px;">
            <strong>Resignation &amp; Discontinuation:</strong> If you choose to resign before completing the internship period or wish to discontinue due to personal reasons, you must follow the company's resignation procedures which include a 1-month notice period. ${d.isUnpaid ? 'In case you are unable to serve the notice period, you must complete the formal handover and clearance process to be relieved.' : 'In case you are unable to serve the notice period, you must pay compensation equal to 1 month&rsquo;s stipend to be relieved.'}
          </li>
          <li>
            <strong>Termination:</strong> VR PI Tech Solutions LLP reserves the right to terminate the internship period or your participation at any stage, including during the training period, without prior notice. In such cases, you will not be entitled to any company benefits.
          </li>
        </ul>

        ${renderFooterContact()}
      `;

    case 2:
      return `
        ${renderHeader(d.officeLocation)}

        <ul style="margin: 8px 0 16px 0; padding-left: 18px; font-size: 10.2pt; line-height: 1.6; color: #1e293b;">
          <li style="margin-bottom: 8px;">
            <strong>Communication &amp; Conduct:</strong> Use your company email for official communication. You must cooperate with and follow all policies and practices of VR PI Tech Solutions LLP for mutual development.
          </li>
          <li>
            <strong>Property Return:</strong> All company property, equipment, documents, and electronically stored information must be immediately returned at the end of your internship period.
          </li>
        </ul>

        <div style="font-size: 11.5pt; font-weight: 800; color: #0f172a; border-left: 4px solid #1e3a8a; padding-left: 8px; margin: 14px 0 10px 0; letter-spacing: 0.3px;">
          TRAINING POLICY &amp; GUIDELINES
        </div>

        <ul style="margin: 0 0 24px 0; padding-left: 18px; font-size: 10.2pt; line-height: 1.6; color: #1e293b;">
          <li style="margin-bottom: 7px;">
            Acceptance of this offer shows that you agree and are ready to perform your responsibilities with due care, diligence, and in compliance with management norms, including working an 8-hour 30 minutes shift from 11:30 AM to 9:00 PM (including breaks). You will be entitled to one day weekly off (on a weekday).
          </li>
          <li style="margin-bottom: 7px;">
            During the training period, you will receive the benefits applicable to trainees.
          </li>
          <li style="margin-bottom: 7px;">
            All your information will be safe and confidential with VR PI Tech Solutions LLP. Similarly, all the information acquired during the course of your employment shall remain confidential and you shall refrain from using it for your own purpose or from disclosing it to any third party.
          </li>
          <li style="margin-bottom: 7px;">
            Upon conclusion of your employment, you will immediately return all of its property, equipment, and documents including electronically stored information.
          </li>
          <li style="margin-bottom: 7px;">
            You will have to cooperate with and follow all policies and practices of VR PI Tech Solutions LLP for your professional development and the development of VR PI Tech Solutions LLP.
          </li>
          <li style="margin-bottom: 7px;">
            Post successful completion of the training tenure, you will be prone to exciting pre-placement offers from VR PI Tech Solutions LLP.
          </li>
          <li>
            ${d.isUnpaid ? 'This is an unpaid internship focused on hands-on training and practical industry exposure.' : 'The stipend cycle will start along with your OJT.'}
          </li>
        </ul>

        <p style="margin: 20px 0 16px 0; font-size: 10.5pt; color: #1e293b;">
          Please indicate your acceptance of this offer by signing below.
        </p>

        <p style="margin: 0 0 28px 0; font-size: 10.5pt; line-height: 1.55; color: #1e293b;">
          We at <strong>VR PI Tech Solutions LLP</strong> offer a warm welcome to you and look forward to a mutually beneficial experience.
        </p>

        ${renderFooterContact()}
      `;

    case 3:
    default:
      return `
        ${renderHeader(d.officeLocation)}

        <div style="font-size: 11.5pt; font-weight: 800; color: #0f172a; border-left: 4px solid #1e3a8a; padding-left: 8px; margin: 6px 0 10px 0; letter-spacing: 0.3px;">
          ANNEXURE: JOINING DOCUMENTS CHECKLIST
        </div>

        <p style="margin: 0 0 8px 0; font-size: 10.2pt; color: #1e293b;">
          As a part of the joining process, please bring or carry the following documents on your day of joining:
        </p>

        <ul style="margin: 0 0 14px 0; padding-left: 18px; font-size: 10pt; line-height: 1.6; color: #1e293b;">
          <li>One signed/printed copy of the Offer Letter.</li>
          <li>SSLC (X Std) Marks Card &amp; 12th Marks Card (Photocopy).</li>
          <li>Degree / Diploma / Highest qualification certificate along with mark cards (any semester).</li>
          <li>2 passport-size photographs.</li>
          <li>PAN Card, Voter ID &amp; Driving Licence Scans.</li>
          <li><strong>Bank Account Details:</strong> Bank Name, Your Name as per Bank records, Account Number, IFSC Code.</li>
          <li><strong>Original Verification:</strong> Please bring original educational documents (10th/12th mark sheets) or a Government-issued ID Card (Driving Licence / PAN Card) for verification.</li>
        </ul>

        <div style="font-size: 11.5pt; font-weight: 800; color: #0f172a; border-left: 4px solid #1e3a8a; padding-left: 8px; margin: 12px 0 8px 0; letter-spacing: 0.3px;">
          Acceptance
        </div>

        <p style="margin: 0 0 10px 0; font-size: 10pt; line-height: 1.55; color: #1e293b;">
          To confirm your acceptance, sign and return a scanned copy of this letter and the required documents to <strong>talentacquisition@vrpigroup.co.in</strong> within <strong>24 hours</strong>. Failure to respond will result in automatic withdrawal of the offer.
        </p>

        <p style="margin: 0 0 10px 0; font-size: 10pt; line-height: 1.55; color: #1e293b;">
          <strong>Note:</strong> Upon successful completion of your internship, you will receive a Pre-Placement Offer (PPO) with a salary of <strong>${d.ppoOffer}</strong>.
        </p>

        <p style="margin: 0 0 10px 0; font-size: 10pt; line-height: 1.55; color: #1e293b;">
          You must return all company property (documents, equipment, and electronic files) after completing the internship. Confidentiality must be maintained during and after the internship.
        </p>

        <p style="margin: 0 0 18px 0; font-size: 10pt; color: #1e293b;">
          We look forward to having you join our team.
        </p>

        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; margin-top: 16px;">
          <div style="flex: 1;">
            <div style="font-weight: 700; font-size: 10.5pt; color: #0f172a; margin-bottom: 10px;">For VR PI Tech Solutions LLP</div>
            <img src="${VRPI_SIGNATURE_DATA_URI}" class="sig-image" alt="HR Signature" style="height: 46px; display: block; margin-bottom: 4px;" />
            <div style="border-top: 1px solid #475569; width: 190px; padding-top: 4px; font-size: 9.5pt; font-weight: 600; color: #334155;">
              HR Manager
            </div>
          </div>
          <div style="flex: 1;">
            <div style="font-weight: 700; font-size: 10.5pt; color: #0f172a;">Acceptance &amp; Confirmation</div>
            <div style="font-size: 8.5pt; color: #475569; margin-bottom: 42px;">I accept the offer, terms, and conditions.</div>
            <div style="border-top: 1px solid #475569; width: 210px; padding-top: 4px; font-size: 9.5pt; color: #334155;">
              <div>Candidate&rsquo;s Signature</div>
              <div style="margin-top: 6px;">Date: _______________________</div>
            </div>
          </div>
        </div>

        ${renderFooterContact()}
      `;
  }
}

export function renderInternshipOfferFullHtml(d: InternshipOfferData): string {
  let pagesHtml = '';
  for (let i = 1; i <= 3; i++) {
    const body = getInternshipOfferPageHtml(i, d);
    pagesHtml += `
      <div class="page-sheet" id="page-${i}">
        <img src="${VRPI_WATERMARK_DATA_URI}" class="watermark-bg" alt="VR PI Watermark" />
        <div class="page-content-wrapper">
          ${body}
        </div>
        <div class="page-footer-bar">
          <span>VR PI TECH SOLUTIONS LLP — INTERNSHIP OFFER LETTER</span>
          <span>Page ${i} of 3</span>
        </div>
      </div>
    `;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Internship Offer Letter - ${d.candidateName} (3 Pages)</title>
  <style>${getOfferLetterStyles()}</style>
</head>
<body>
  <div class="offer-doc-container">
    ${pagesHtml}
  </div>
</body>
</html>`;
}

