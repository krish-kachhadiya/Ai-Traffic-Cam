import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, Mail, Car } from 'lucide-react'

function TermsOfService() {
  const [showScrollTop, setShowScrollTop] = useState(false)

  useEffect(() => {
    document.title = 'Terms of Service - AI TrafficCam'
    
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400)
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const scrollToSection = (id) => {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center">
              <Car className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">AI TrafficCam</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-12">
        {/* Title Section */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-3">Terms of Service</h1>
          <p className="text-lg text-gray-600 mb-2">
            These terms govern your use of the AI TrafficCam platform. Please read them carefully before using our services.
          </p>
          <p className="text-sm text-gray-500">
            Last updated: January 31, 2026
          </p>
          <div className="mt-6 h-px bg-gray-200"></div>
        </div>

        {/* Table of Contents */}
        <nav className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-12">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Table of Contents</h2>
          <ol className="space-y-2 text-sm">
            <li>
              <button onClick={() => scrollToSection('acceptance')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                1. Acceptance of Terms
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('eligibility')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                2. Eligibility
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('user-responsibilities')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                3. User Responsibilities
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('violations-enforcement')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                4. Traffic Violations and Enforcement
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('payments-refunds')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                5. Payments, Fees, and Refunds
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('dispute-process')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                6. Dispute and Appeal Process
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('system-availability')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                7. System Availability
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('limitations')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                8. Limitations of Liability
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('prohibited-activities')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                9. Prohibited Activities
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('termination')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                10. Termination of Access
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('governing-law')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                11. Governing Law
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('grievance-contact')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                12. Grievance and Contact
              </button>
            </li>
          </ol>
        </nav>

        {/* Content Sections */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 space-y-12">
          {/* Section 1 */}
          <section id="acceptance">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Acceptance of Terms</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              By accessing or using the AI TrafficCam platform, you agree to be bound by these Terms of Service and our Privacy Policy. If you do not agree with any part of these terms, you must not use this service.
            </p>
            <p className="text-gray-700 leading-relaxed mb-4">
              These terms constitute a legally binding agreement between you and the AI TrafficCam system operated under the authority of Indian traffic enforcement agencies.
            </p>
            <p className="text-gray-700 leading-relaxed">
              Your continued use of the platform after any modifications to these terms indicates your acceptance of the updated terms.
            </p>
          </section>

          {/* Section 2 */}
          <section id="eligibility">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Eligibility</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              To use AI TrafficCam, you must meet the following criteria:
            </p>
            <ul className="list-disc list-inside space-y-3 text-gray-700 mb-4">
              <li>Be at least 18 years of age or the legal driving age in India</li>
              <li>Be a resident of India or hold valid Indian vehicle registration</li>
              <li>Possess a valid email address and phone number</li>
              <li>Have legal authority to represent the vehicle(s) registered under your account</li>
              <li>Not be barred from using government services due to legal restrictions</li>
            </ul>
            <p className="text-gray-700 leading-relaxed">
              Police officers and administrators must have valid government credentials and proper authorization to access their respective portals.
            </p>
          </section>

          {/* Section 3 */}
          <section id="user-responsibilities">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">3. User Responsibilities</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              As a user of AI TrafficCam, you agree to:
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Account Security</h3>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Keep your login credentials confidential</li>
              <li>Use a strong password and change it periodically</li>
              <li>Immediately notify us of any unauthorized account access</li>
              <li>Not share your account with others</li>
              <li>Log out after each session on shared devices</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Accurate Information</h3>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Provide truthful and accurate personal information</li>
              <li>Update vehicle registration details when they change</li>
              <li>Ensure contact information is current for receiving notifications</li>
              <li>Submit genuine documents during verification processes</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Lawful Use</h3>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Use the platform only for legitimate traffic enforcement purposes</li>
              <li>Comply with all applicable traffic laws and regulations</li>
              <li>Not attempt to manipulate or circumvent the system</li>
              <li>Not submit false evidence or fraudulent disputes</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section id="violations-enforcement">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Traffic Violations and Enforcement</h2>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">AI Detection Process</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Traffic violations are detected using AI-powered video analysis systems. While our technology is highly accurate, all violations undergo mandatory review by authorized police officers before challan issuance.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Evidence Standards</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Each violation includes timestamped video footage, photographic evidence, location data, and AI detection metadata. This evidence is admissible in legal proceedings and meets the standards required under the Motor Vehicle Act.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Notification Process</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              You will be notified of violations via email and SMS sent to the contact information associated with your vehicle registration. It is your responsibility to check these communications regularly.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Challan Issuance</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Once a violation is approved by police review, an e-challan is automatically generated and issued to the registered vehicle owner. The challan amount is determined based on violation type and applicable Motor Vehicle Act provisions.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Legal Authority</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              AI TrafficCam operates under the legal framework of the Motor Vehicle Act, 1988, and relevant amendments. Failure to pay issued challans may result in penalties, court proceedings, or vehicle registration suspension as per law.
            </p>
          </section>

          {/* Section 5 */}
          <section id="payments-refunds">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Payments, Fees, and Refunds</h2>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Payment Methods</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              AI TrafficCam accepts online payments via UPI, credit/debit cards, net banking, and other authorized payment gateways. All transactions are processed securely through encrypted channels.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Payment Deadlines</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Challans must be paid within the stipulated time period displayed on the violation notice. Late payments may incur additional penalties as per the applicable late fee percentage configured by authorities.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Transaction Fees</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Payment gateway charges, if any, are clearly disclosed before transaction completion. These charges are determined by the payment service provider and are non-refundable.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Refund Policy</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Refunds are processed only in the following circumstances:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Successful dispute resolution resulting in violation dismissal</li>
              <li>Duplicate payment errors (refund of excess amount)</li>
              <li>Technical errors leading to incorrect charge amounts</li>
              <li>System failures causing payment deduction without challan settlement</li>
            </ul>
            <p className="text-gray-700 leading-relaxed mb-4">
              Refunds are initiated within 7-14 working days after approval. The actual credit to your account depends on your bank or payment provider.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Receipt and Records</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Digital receipts and e-challan PDFs are generated immediately upon successful payment. You can access and download these documents anytime from your payment history. These are legally valid proof of payment.
            </p>
          </section>

          {/* Section 6 */}
          <section id="dispute-process">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Dispute and Appeal Process</h2>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Right to Dispute</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              If you believe a violation was issued in error, you have the right to file a dispute through the platform. Disputes must be filed within the allowed timeframe specified on the challan notice.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Evidence Submission</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              When filing a dispute, you may submit supporting evidence such as:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Alternative video footage or photographs</li>
              <li>Vehicle servicing records proving the vehicle was not in use</li>
              <li>Insurance or theft reports if vehicle was stolen</li>
              <li>Registration transfer documents if ownership changed</li>
              <li>Technical explanations for license plate misreads</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">AI-Assisted Review</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Disputes undergo AI-assisted analysis to identify potential errors in the original detection. The system checks for evidence consistency, detection confidence levels, and technical anomalies.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Police Review</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              All disputes are reviewed by senior traffic officers who examine both the original evidence and your submitted materials. Officers have the authority to approve or reject disputes based on merits.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Dispute Outcomes</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Possible outcomes include:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Approved: Challan dismissed, payment refunded if already made</li>
              <li>Rejected: Original challan stands, payment required immediately</li>
              <li>Under Review: Additional investigation required, decision pending</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Further Appeals</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              If your dispute is rejected and you remain unsatisfied, you may appeal to the jurisdictional traffic court as per standard legal procedures. The system provides all necessary documentation for court proceedings.
            </p>
          </section>

          {/* Section 7 */}
          <section id="system-availability">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">7. System Availability</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              We strive to ensure AI TrafficCam is available 24/7, but system downtime may occur due to:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Scheduled maintenance and upgrades</li>
              <li>Emergency security patches</li>
              <li>Server infrastructure issues</li>
              <li>Network connectivity problems</li>
              <li>Unforeseen technical failures</li>
            </ul>
            <p className="text-gray-700 leading-relaxed mb-4">
              Planned maintenance will be announced in advance when possible. During downtime, challan deadlines may be automatically extended to ensure you are not penalized for inability to make payments.
            </p>
            <p className="text-gray-700 leading-relaxed">
              We are not liable for any losses arising from system unavailability, provided reasonable efforts are made to restore services promptly.
            </p>
          </section>

          {/* Section 8 */}
          <section id="limitations">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Limitations of Liability</h2>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">AI Detection Accuracy</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              While our AI systems are trained to high accuracy standards, no automated detection is perfect. We implement mandatory human review to minimize errors, but cannot guarantee 100% accuracy in all scenarios.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Data Loss</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              We maintain regular backups and implement disaster recovery procedures. However, we are not liable for data loss resulting from catastrophic events, cyberattacks, or circumstances beyond reasonable control.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Third-Party Services</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              AI TrafficCam integrates with payment gateways, SMS providers, and email services. We are not responsible for failures, delays, or errors caused by these third-party providers.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Consequential Damages</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              To the maximum extent permitted by law, we are not liable for indirect, incidental, or consequential damages arising from use of the platform, including lost time, reputation damage, or business interruption.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Limitation Amount</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Our total liability for any claim related to the platform is limited to the amount of the specific challan in question or Rs. 10,000, whichever is lower.
            </p>
          </section>

          {/* Section 9 */}
          <section id="prohibited-activities">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Prohibited Activities</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              The following activities are strictly forbidden and may result in account termination and legal action:
            </p>
            <ul className="list-disc list-inside space-y-3 text-gray-700">
              <li>Attempting to hack, breach, or unauthorized access to system databases</li>
              <li>Reverse engineering AI models or extraction of proprietary algorithms</li>
              <li>Submitting false evidence or forged documents in disputes</li>
              <li>Creating multiple accounts to evade payment or enforcement</li>
              <li>Impersonating police officers or government officials</li>
              <li>Automated scraping or data mining without authorization</li>
              <li>Denial-of-service attacks or system sabotage attempts</li>
              <li>Sharing login credentials with unauthorized persons</li>
              <li>Manipulating evidence files or tampering with vehicle data</li>
              <li>Harassment or abuse of support staff or officers</li>
              <li>Using the platform for commercial purposes without permission</li>
              <li>Violating any applicable laws or regulations</li>
            </ul>
            <p className="text-gray-700 leading-relaxed mt-4">
              Violations of these terms may result in criminal prosecution under the Information Technology Act, 2000, and other applicable laws.
            </p>
          </section>

          {/* Section 10 */}
          <section id="termination">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Termination of Access</h2>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Voluntary Termination</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              You may request account closure at any time by contacting support. Upon closure:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Your login access will be revoked</li>
              <li>Personal information will be retained as per data retention policy</li>
              <li>Outstanding challans must still be paid</li>
              <li>Violation records remain archived for legal compliance</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Involuntary Termination</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              We reserve the right to suspend or terminate your account if you:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Violate these Terms of Service</li>
              <li>Engage in fraudulent or illegal activities</li>
              <li>Repeatedly submit frivolous disputes</li>
              <li>Pose a security threat to the system</li>
              <li>Are subject to court orders prohibiting system use</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Effect of Termination</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Termination does not absolve you of payment obligations or legal responsibilities. All issued challans remain enforceable. Evidence records are preserved for the full statutory retention period.
            </p>
          </section>

          {/* Section 11 */}
          <section id="governing-law">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">11. Governing Law</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              These Terms of Service are governed by the laws of India. Specifically:
            </p>
            <ul className="list-disc list-inside space-y-3 text-gray-700 mb-4">
              <li>Motor Vehicle Act, 1988 and subsequent amendments</li>
              <li>Information Technology Act, 2000</li>
              <li>Indian Penal Code provisions related to traffic offenses</li>
              <li>Central Motor Vehicle Rules, 1989</li>
              <li>State-specific traffic regulations where applicable</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Jurisdiction</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Any disputes arising from these terms or use of the platform shall be subject to the exclusive jurisdiction of courts in New Delhi, India. By using AI TrafficCam, you consent to this jurisdiction.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Dispute Resolution</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Before pursuing legal action, users are encouraged to attempt resolution through our internal grievance mechanism. Most disputes can be resolved through this process without court involvement.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Severability</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              If any provision of these terms is found to be unenforceable or invalid, that provision shall be limited or eliminated to the minimum extent necessary, and the remaining provisions shall remain in full force and effect.
            </p>
          </section>

          {/* Section 12 */}
          <section id="grievance-contact">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">12. Grievance and Contact</h2>
            <p className="text-gray-700 leading-relaxed mb-6">
              For questions, complaints, or clarifications regarding these Terms of Service, please contact:
            </p>
            
            <div className="bg-gray-50 rounded-lg border border-gray-200 p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Customer Support</h3>
              <div className="space-y-2 text-gray-700">
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Email:</span> support@aitrafficcam.gov.in
                </p>
                <p className="flex items-center gap-2">
                  <span className="font-medium">Hours:</span>
                  <span>Monday - Friday, 9:00 AM - 6:00 PM IST</span>
                </p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg border border-gray-200 p-6 mt-4">
              <h3 className="font-semibold text-gray-900 mb-4">Grievance Officer</h3>
              <div className="space-y-2 text-gray-700">
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Email:</span> grievance@aitrafficcam.gov.in
                </p>
                <p className="flex items-start gap-2">
                  <span className="font-medium">Address:</span>
                  <span>
                    AI TrafficCam<br />
                    Traffic Enforcement Division<br />
                    Ministry of Road Transport and Highways<br />
                    New Delhi, India
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="font-medium">Response Time:</span>
                  <span>Within 7 working days</span>
                </p>
              </div>
            </div>

            <p className="text-sm text-gray-600 mt-6">
              For technical issues or payment problems, use the in-app support chat or email support team directly. For legal complaints, contact the Grievance Officer.
            </p>
          </section>
        </div>

        {/* Acknowledgment Box */}
        <div className="bg-primary-50 border-l-4 border-primary-600 p-6 mt-12 rounded-r-lg">
          <p className="text-gray-900 font-medium mb-2">Acknowledgment</p>
          <p className="text-gray-700 text-sm leading-relaxed">
            By using AI TrafficCam, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service. 
            If you do not agree to these terms, you must discontinue use of the platform immediately.
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center text-sm text-gray-600">
            <p className="font-medium text-gray-900 mb-2">AI TrafficCam</p>
            <p className="mb-2">Official Traffic Enforcement System</p>
            <p className="mb-4">Jurisdiction: India</p>
            <div className="flex items-center justify-center gap-4 text-xs">
              <Link to="/privacy-policy" className="hover:text-primary-600 transition-colors">
                Privacy Policy
              </Link>
              <span>•</span>
              <Link to="/terms-of-service" className="hover:text-primary-600 transition-colors">
                Terms of Service
              </Link>
              <span>•</span>
              <a href="mailto:support@aitrafficcam.gov.in" className="hover:text-primary-600 transition-colors">
                support@aitrafficcam.gov.in
              </a>
            </div>
            <p className="mt-4 text-gray-500">© 2026 AI TrafficCam. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Scroll to Top Button */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-8 right-8 w-12 h-12 bg-primary-600 hover:bg-primary-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-300 z-50"
          aria-label="Scroll to top"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  )
}

export default TermsOfService
