import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, Mail, Car } from 'lucide-react'

function PrivacyPolicy() {
  const [showScrollTop, setShowScrollTop] = useState(false)

  useEffect(() => {
    document.title = 'Privacy Policy - AI TrafficCam'
    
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
          <h1 className="text-4xl font-bold text-gray-900 mb-3">Privacy Policy</h1>
          <p className="text-lg text-gray-600 mb-2">
            Your privacy is important to us. This policy explains how we collect, use, and protect your personal information.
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
              <button onClick={() => scrollToSection('introduction')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                1. Introduction
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('information-collect')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                2. Information We Collect
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('how-we-use')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                3. How We Use Your Information
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('ai-disclosure')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                4. AI and Surveillance Disclosure
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('data-sharing')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                5. Data Sharing and Disclosure
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('data-retention')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                6. Data Retention Policy
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('citizen-rights')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                7. Your Rights as a Citizen
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('security')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                8. Security Measures
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('policy-updates')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                9. Policy Updates
              </button>
            </li>
            <li>
              <button onClick={() => scrollToSection('contact')} className="text-primary-600 hover:text-primary-700 hover:underline text-left">
                10. Contact Information
              </button>
            </li>
          </ol>
        </nav>

        {/* Content Sections */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 space-y-12">
          {/* Section 1 */}
          <section id="introduction">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Introduction</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              AI TrafficCam is an official traffic enforcement platform operated under the jurisdiction of Indian traffic authorities. We are committed to protecting the privacy and security of all users who interact with our system.
            </p>
            <p className="text-gray-700 leading-relaxed mb-4">
              This Privacy Policy applies to all users including citizens, vehicle owners, police officers, and system administrators. By using AI TrafficCam, you acknowledge that you have read and understood this policy.
            </p>
            <p className="text-gray-700 leading-relaxed">
              We comply with the Information Technology Act, 2000, and the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011, as applicable in India.
            </p>
          </section>

          {/* Section 2 */}
          <section id="information-collect">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Information We Collect</h2>
            
            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">User Account Data</h3>
            <p className="text-gray-700 leading-relaxed mb-3">
              When you register for an account, we collect:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Full name</li>
              <li>Email address</li>
              <li>Phone number</li>
              <li>Residential address (for challan delivery)</li>
              <li>Government-issued identification documents (as required by law)</li>
              <li>Password (stored in encrypted form)</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Vehicle Registration Data</h3>
            <p className="text-gray-700 leading-relaxed mb-3">
              For vehicle registration, we collect:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Vehicle registration number</li>
              <li>Vehicle make, model, and year</li>
              <li>Vehicle category (two-wheeler, four-wheeler, commercial)</li>
              <li>Registration certificate details</li>
              <li>Insurance information (if provided)</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Violation and Evidence Data</h3>
            <p className="text-gray-700 leading-relaxed mb-3">
              When violations are detected, we collect:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Date, time, and location of violation</li>
              <li>Type of violation detected</li>
              <li>Video footage and photographic evidence</li>
              <li>License plate information extracted via AI</li>
              <li>AI confidence scores and detection metadata</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Payment and Transaction Data</h3>
            <p className="text-gray-700 leading-relaxed mb-3">
              For payment processing, we collect:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Payment method (UPI, card, net banking)</li>
              <li>Transaction ID and payment gateway reference</li>
              <li>Payment amount and timestamp</li>
              <li>Receipt and e-challan download records</li>
            </ul>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">System Usage Data</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              We automatically collect technical information including IP address, browser type, device information, login timestamps, and pages accessed. This data is used for security monitoring and system performance optimization.
            </p>
          </section>

          {/* Section 3 */}
          <section id="how-we-use">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">3. How We Use Your Information</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              Your information is used exclusively for the following lawful purposes:
            </p>
            <ul className="list-disc list-inside space-y-3 text-gray-700">
              <li>Identifying vehicle owners for traffic violation enforcement</li>
              <li>Generating and issuing e-challans as per Motor Vehicle Act provisions</li>
              <li>Processing payments and maintaining financial records</li>
              <li>Facilitating dispute resolution and appeal processes</li>
              <li>Sending official notifications regarding violations, payments, and disputes</li>
              <li>Maintaining audit trails for legal compliance</li>
              <li>Improving AI detection accuracy through supervised learning</li>
              <li>Generating anonymized statistics for traffic safety analysis</li>
              <li>Detecting and preventing fraudulent activities</li>
              <li>Ensuring system security and operational integrity</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section id="ai-disclosure">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">4. AI and Surveillance Disclosure</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              AI TrafficCam employs artificial intelligence and computer vision technologies to detect traffic violations. It is important that you understand how these systems operate:
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Automated Video Analysis</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Traffic surveillance footage is analyzed using deep learning models (YOLOv8) to detect vehicles, helmets, traffic signals, and movement patterns. This analysis is automated but all violation decisions are reviewed by authorized traffic officers before challan issuance.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">License Plate Recognition</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              We use Optical Character Recognition (OCR) technology to extract license plate numbers from video evidence. The accuracy of plate recognition may vary based on video quality, lighting conditions, and plate visibility. Misreads are manually corrected by officers during review.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Human Oversight</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              No challan is issued solely based on AI detection. Every violation flagged by the system undergoes mandatory review by a trained police officer who verifies the evidence before approval. This ensures accountability and reduces false positives.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Surveillance Scope</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Video surveillance is conducted only at designated public traffic locations such as intersections, highways, and enforcement zones. Cameras do not monitor private property. All camera locations are publicly disclosed and comply with traffic enforcement regulations.
            </p>
          </section>

          {/* Section 5 */}
          <section id="data-sharing">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Data Sharing and Disclosure</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              Your personal information is treated with strict confidentiality. We share data only in the following circumstances:
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Law Enforcement Agencies</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Violation data, evidence footage, and vehicle ownership information may be shared with traffic police departments, Regional Transport Offices (RTOs), and judicial authorities as required for enforcement and legal proceedings.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Payment Gateway Providers</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Minimal transaction data is shared with authorized payment processors (UPI, card networks) to facilitate secure online payments. We do not store full credit card details on our servers.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Legal Obligations</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              We may disclose information when required by court orders, government investigations, or statutory compliance under Indian law. Such disclosures are documented and auditable.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">No Commercial Use</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Your personal data is never sold, rented, or shared with third-party marketers or advertisers. This system exists solely for traffic enforcement purposes.
            </p>
          </section>

          {/* Section 6 */}
          <section id="data-retention">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Data Retention Policy</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              We retain your data for the following periods:
            </p>
            <ul className="list-disc list-inside space-y-3 text-gray-700 mb-4">
              <li>User account data: Retained while account is active, plus 3 years after closure</li>
              <li>Violation records: Retained for 7 years as per Motor Vehicle Act requirements</li>
              <li>Evidence footage: Retained for 1 year after violation resolution or dispute closure</li>
              <li>Payment records: Retained for 7 years for financial audit compliance</li>
              <li>Audit logs: Retained for 5 years for security and legal purposes</li>
            </ul>
            <p className="text-gray-700 leading-relaxed">
              After the retention period expires, data is securely deleted or anonymized. You may request earlier deletion where legally permissible.
            </p>
          </section>

          {/* Section 7 */}
          <section id="citizen-rights">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Your Rights as a Citizen</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              Under Indian data protection principles, you have the following rights:
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Right to Access</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              You can view all your violation records, evidence footage, payment history, and account information through your citizen dashboard. For additional records, contact our support desk.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Right to Correction</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              If your personal information or vehicle details are incorrect, you may update them through your profile settings or request corrections by contacting support with valid documentation.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Right to Dispute</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              You have the right to dispute any violation if you believe the detection is erroneous. Our dispute resolution process includes evidence review and AI-assisted analysis to ensure fair outcomes.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Right to Delete</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              You may request account deletion. However, violation records and legal evidence must be retained as per Motor Vehicle Act mandates even after account closure.
            </p>

            <h3 className="text-lg font-semibold text-gray-900 mb-3 mt-6">Right to Grievance Redressal</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              If you have privacy concerns or data-related complaints, you may contact our Grievance Officer using the details provided at the end of this policy.
            </p>
          </section>

          {/* Section 8 */}
          <section id="security">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Security Measures</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              We implement industry-standard security practices to protect your data:
            </p>
            <ul className="list-disc list-inside space-y-3 text-gray-700">
              <li>Passwords are encrypted using bcrypt hashing (never stored in plain text)</li>
              <li>All API communication uses HTTPS/TLS encryption</li>
              <li>JWT-based authentication with automatic token expiration</li>
              <li>Database connection pooling with access controls</li>
              <li>Regular security audits and vulnerability assessments</li>
              <li>Role-based access control to limit data exposure</li>
              <li>Comprehensive audit logging for all data access</li>
              <li>Evidence files stored with access tracking</li>
              <li>Automated session timeouts to prevent unauthorized access</li>
              <li>Multi-factor authentication available for sensitive accounts</li>
            </ul>
            <p className="text-gray-700 leading-relaxed mt-4">
              While we employ robust security measures, no system is completely immune to threats. Users are advised to keep their login credentials confidential and report suspicious activities immediately.
            </p>
          </section>

          {/* Section 9 */}
          <section id="policy-updates">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Policy Updates</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              This Privacy Policy may be updated periodically to reflect changes in:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 mb-4">
              <li>Legal and regulatory requirements</li>
              <li>System features and capabilities</li>
              <li>Security practices and standards</li>
              <li>Data retention policies</li>
            </ul>
            <p className="text-gray-700 leading-relaxed mb-4">
              Material changes will be communicated via email and in-app notifications. Continued use of the platform after policy updates constitutes acceptance of the revised terms.
            </p>
            <p className="text-gray-700 leading-relaxed">
              We recommend reviewing this policy periodically to stay informed about how your data is protected.
            </p>
          </section>

          {/* Section 10 */}
          <section id="contact">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Contact Information</h2>
            <p className="text-gray-700 leading-relaxed mb-6">
              For privacy-related questions, data access requests, or grievances, please contact:
            </p>
            
            <div className="bg-gray-50 rounded-lg border border-gray-200 p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Grievance Officer</h3>
              <div className="space-y-2 text-gray-700">
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Email:</span> privacy@aitrafficcam.gov.in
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
              For urgent security concerns, please mark your communication as "URGENT - SECURITY" in the subject line.
            </p>
          </section>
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

export default PrivacyPolicy
