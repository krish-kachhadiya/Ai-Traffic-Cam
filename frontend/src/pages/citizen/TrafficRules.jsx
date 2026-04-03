import { useState } from 'react'
import { ChevronDown, ChevronUp, ShieldCheck, AlertCircle, Info } from 'lucide-react'

function TrafficRules() {
  const [expandedSection, setExpandedSection] = useState(null)

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section)
  }

  const rules = [
    {
      id: 'general',
      title: 'General Traffic Rules',
      icon: ShieldCheck,
      color: 'blue',
      items: [
        'Seatbelt mandatory for driver and front passenger',
        'Helmet compulsory for two-wheeler riders and pillion passengers',
        'Obey all traffic signals and road signs',
        'Maintain lane discipline - do not change lanes abruptly',
        'No mobile phone usage while driving (hands-free allowed)',
        'Follow speed limits as per road signage',
        'Give way to pedestrians at zebra crossings',
        'Do not drive under influence of alcohol or drugs',
        'Use indicators before turning or changing lanes',
        'Maintain safe distance from vehicle ahead'
      ]
    },
    {
      id: 'compliance',
      title: 'Vehicle & Driver Compliance',
      icon: AlertCircle,
      color: 'green',
      items: [
        'Valid driving license required for the vehicle category being driven',
        'Vehicle Registration Certificate (RC) must be carried',
        'Active vehicle insurance policy is mandatory',
        'Valid Pollution Under Control (PUC) certificate required',
        'Number plates must be clearly visible and readable',
        'Vehicle fitness certificate for commercial vehicles',
        'Two-wheeler riders must wear ISI marked helmets',
        'Child passengers under 12 years must not sit in the front seat',
        'Commercial vehicles must display permit and fitness certificates',
        'Vehicles must be maintained in roadworthy condition'
      ]
    }
  ]

  const fines = [
    { violation: 'No Helmet', fine: '₹500', severity: 'medium' },
    { violation: 'No Seatbelt', fine: '₹500', severity: 'medium' },
    { violation: 'Signal Jump / Red Light Violation', fine: '₹1,000', severity: 'high' },
    { violation: 'Over Speeding', fine: '₹1,000 - ₹2,000', severity: 'high' },
    { violation: 'Wrong Way Driving', fine: '₹3,000 - ₹5,000', severity: 'critical' },
    { violation: 'Mobile Phone Usage', fine: '₹1,000', severity: 'medium' },
    { violation: 'Triple Riding (Two-Wheeler)', fine: '₹500', severity: 'medium' },
    { violation: 'No Valid License', fine: '₹5,000', severity: 'critical' },
    { violation: 'No Insurance', fine: '₹2,000', severity: 'high' },
    { violation: 'Illegal Parking', fine: '₹500', severity: 'low' }
  ]

  const enforcement = [
    {
      title: 'AI-Based Detection',
      description: 'Traffic cameras equipped with AI technology continuously monitor roads to detect violations automatically. The system analyzes multiple frames to ensure accuracy.'
    },
    {
      title: 'Challan Generation',
      description: 'When a violation is detected with high confidence, the system generates a digital challan (e-challan) linked to your vehicle registration number.'
    },
    {
      title: 'Evidence Collection',
      description: 'Every violation includes photographic or video evidence showing the violation, timestamp, location, and vehicle details for transparency.'
    },
    {
      title: 'Notification',
      description: 'Citizens receive notifications via registered mobile number and email about new violations, payment reminders, and dispute updates.'
    },
    {
      title: 'Payment Deadline',
      description: 'Fines must be paid within the specified due date. Late fees may be applied after the deadline expires.'
    },
    {
      title: 'Late Fee Application',
      description: 'If payment is not made by the due date, additional late fees are automatically calculated and added to the total amount.'
    }
  ]

  const rights = [
    {
      title: 'Right to View Evidence',
      description: 'You can access complete photographic or video evidence of the violation, including timestamp and location details.'
    },
    {
      title: 'Right to File Dispute',
      description: 'If you believe a challan was issued incorrectly, you have the right to file a dispute with valid reasons and supporting documents.'
    },
    {
      title: 'Right to Payment Receipt',
      description: 'Upon successful payment, you receive an official receipt that serves as proof of fine payment and violation closure.'
    },
    {
      title: 'Right to Data Privacy',
      description: 'Your personal information, payment details, and violation records are stored securely and used only for traffic enforcement purposes.'
    },
    {
      title: 'Right to Fair Review',
      description: 'All disputes are reviewed by authorized traffic officials. Payment is paused during the review period.'
    },
    {
      title: 'Right to Transparency',
      description: 'The entire process from detection to resolution is transparent with clear communication at every step.'
    }
  ]

  const getSeverityColor = (severity) => {
    const colors = {
      low: 'bg-green-50 text-green-700 border-green-200',
      medium: 'bg-yellow-50 text-yellow-700 border-yellow-200',
      high: 'bg-orange-50 text-orange-700 border-orange-200',
      critical: 'bg-red-50 text-red-700 border-red-200'
    }
    return colors[severity] || colors.medium
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-lg p-8 text-white">
        <h1 className="text-3xl font-bold mb-3">Traffic Rules & Guidelines</h1>
        <p className="text-blue-100 text-lg mb-4">
          Know your responsibilities, penalties, and citizen rights
        </p>
        <div className="bg-blue-500/30 border border-blue-400/30 rounded-lg p-4 flex items-start gap-3">
          <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-blue-50">
            Rules are based on the Motor Vehicles Act and local traffic enforcement regulations. 
            Understanding these rules helps ensure road safety for everyone.
          </p>
        </div>
      </div>

      {/* Traffic Rules Sections */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">Traffic Rules & Compliance</h2>
        {rules.map((section) => (
          <div key={section.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
            <button
              onClick={() => toggleSection(section.id)}
              className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg bg-${section.color}-50 flex items-center justify-center`}>
                  <section.icon className={`w-5 h-5 text-${section.color}-600`} />
                </div>
                <h3 className="font-semibold text-gray-900">{section.title}</h3>
              </div>
              {expandedSection === section.id ? (
                <ChevronUp className="w-5 h-5 text-gray-400" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-400" />
              )}
            </button>
            {expandedSection === section.id && (
              <div className="px-5 pb-5 border-t border-gray-100">
                <ul className="space-y-2.5 mt-4">
                  {section.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-gray-700">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Fines & Penalties Table */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Fines & Penalties</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Violation Type</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Fine Amount</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Severity</th>
              </tr>
            </thead>
            <tbody>
              {fines.map((item, idx) => (
                <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-4 text-sm text-gray-900">{item.violation}</td>
                  <td className="py-3 px-4 text-sm font-medium text-gray-900">{item.fine}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${getSeverityColor(item.severity)}`}>
                      {item.severity.charAt(0).toUpperCase() + item.severity.slice(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-600 mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
          <strong>Note:</strong> Fines may vary based on repeat offenses, vehicle type, and local jurisdiction. 
          Amounts shown are base fines and may be subject to additional charges.
        </p>
      </div>

      {/* Enforcement Process */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Enforcement & System Actions</h2>
        <div className="space-y-4">
          {enforcement.map((item, idx) => (
            <div key={idx} className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 font-semibold text-sm">
                {idx + 1}
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-1">{item.title}</h4>
                <p className="text-sm text-gray-600">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Citizen Rights */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Citizen Rights & Transparency</h2>
        <p className="text-sm text-gray-600 mb-5">
          The system is designed to be fair, transparent, and accountable. As a citizen, you have the following rights:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rights.map((right, idx) => (
            <div key={idx} className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                  ✓
                </div>
                {right.title}
              </h4>
              <p className="text-sm text-blue-800">{right.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Information */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-5">
        <p className="text-sm text-gray-700 leading-relaxed">
          <strong className="text-gray-900">Important:</strong> These guidelines are provided for educational purposes 
          to help citizens understand traffic rules and system operations. For legal matters or specific case questions, 
          please consult with traffic authorities or legal advisors. Always follow local traffic regulations and drive safely.
        </p>
      </div>
    </div>
  )
}

export default TrafficRules
