import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Send, Bot, User, AlertCircle, DollarSign, FileText, BookOpen, HelpCircle, ExternalLink, Mail, Clock } from 'lucide-react'
import { violationAPI } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'

/**
 * CONTEXT-AWARE HELP CHAT ASSISTANT (ENHANCED)
 * 
 * This bot uses strict intent mapping with keyword/synonym matching.
 * Enhanced with:
 * - Real user data integration (violations, payments, disputes)
 * - Context-aware personalized responses
 * - Smart action suggestions
 * - Session memory for better conversations
 * - Escalation to human support when needed
 * 
 * NO AI hallucination - all responses are predefined and structured.
 * 
 * Core Architecture:
 * 1. Intent Detection (WHY_CHALLAN, PAY_FINE, FILE_DISPUTE, etc.)
 * 2. Keyword/Synonym Matching (pay -> PAY_FINE, wrong -> AI_WRONG, etc.)
 * 3. Context-Aware Responses (uses real user data)
 * 4. Smart Action Suggestions (clickable next steps)
 * 5. Session Memory (remembers conversation context)
 * 6. Smart Fallback (helpful redirect, never "I don't understand")
 */

// INTENT DEFINITIONS - These are the core supported intents
const INTENTS = {
  GREETING: 'GREETING',
  WHY_CHALLAN: 'WHY_CHALLAN',
  PAY_FINE: 'PAY_FINE',
  FILE_DISPUTE: 'FILE_DISPUTE',
  AI_WRONG: 'AI_WRONG',
  VIEW_EVIDENCE: 'VIEW_EVIDENCE',
  PAYMENT_STATUS: 'PAYMENT_STATUS',
  LATE_PAYMENT: 'LATE_PAYMENT',
  TRAFFIC_RULES: 'TRAFFIC_RULES',
  SYSTEM_INFO: 'SYSTEM_INFO',
  DISPUTE_STATUS: 'DISPUTE_STATUS',
  CONTACT: 'CONTACT'
}

// INTENT RESPONSES - Structured, professional, government-style
const INTENT_RESPONSES = {
  [INTENTS.GREETING]: {
    title: '👋 Welcome to Traffic Help',
    text: 'I can help you with violations, payments, disputes, and general queries about the traffic enforcement system.',
    steps: null,
    links: null,
    followUp: ['Why did I receive a challan?', 'How can I pay my fine?', 'How do I file a dispute?']
  },
  [INTENTS.WHY_CHALLAN]: {
    title: '📋 Why You Received a Challan',
    text: 'A challan (e-challan) is issued when our AI-powered cameras detect a traffic rule violation. Every violation is verified by authorized officials before being issued.',
    steps: [
      'Camera captures traffic violation',
      'AI analyzes multiple frames for accuracy',
      'Traffic official reviews and approves',
      'Challan is generated and sent to registered address'
    ],
    links: { 'View My Violations': '/citizen/violations', 'Traffic Rules': '/citizen/rules' },
    followUp: ['Can I see proof?', 'What if AI is wrong?', 'How can I pay?']
  },
  [INTENTS.PAY_FINE]: {
    title: '💳 How to Pay Your Traffic Fine',
    text: 'You can pay your challan securely through the portal in just a few simple steps.',
    steps: [
      'Go to My Violations section',
      'Select the violation with status "Issued"',
      'Click "Pay Now" button',
      'Complete payment using UPI, Card, or Net Banking',
      'Download E-Challan PDF as proof of payment'
    ],
    links: { 'View My Violations': '/citizen/violations', 'Payment History': '/citizen/payments' },
    followUp: ['Is payment safe?', 'What about late fees?', 'View my violations']
  },
  [INTENTS.FILE_DISPUTE]: {
    title: '📝 How to File a Dispute',
    text: 'If you believe a challan was issued incorrectly, you can file a dispute. Payment is paused during review.',
    steps: [
      'Open the violation details page',
      'Click "File Dispute" button',
      'Select dispute reason from dropdown',
      'Provide detailed explanation',
      'Attach supporting documents (optional)',
      'Submit for official review'
    ],
    links: { 'View My Violations': '/citizen/violations' },
    followUp: ['What happens after dispute?', 'Can I see evidence?', 'How long is review?']
  },
  [INTENTS.AI_WRONG]: {
    title: '⚠️ If You Think AI Made a Mistake',
    text: 'All AI detections are reviewed by traffic officials. However, if you believe there is an error, you can file a dispute with evidence.',
    steps: [
      'Review the violation evidence (photo/video)',
      'If error is clear, file a dispute',
      'Provide explanation and supporting documents',
      'Officials will review your case',
      'You will be notified of the decision'
    ],
    links: { 'View Evidence': '/citizen/violations', 'File Dispute': '/citizen/violations' },
    followUp: ['How do I file a dispute?', 'Can I see proof?', 'Who reviews disputes?']
  },
  [INTENTS.VIEW_EVIDENCE]: {
    title: '🔍 Viewing Violation Evidence',
    text: 'Yes, complete photographic or video evidence is available for every violation issued.',
    steps: [
      'Go to My Violations',
      'Click on the violation you want to review',
      'View evidence images or video clips',
      'Check timestamp, location, and vehicle details'
    ],
    links: { 'View My Violations': '/citizen/violations' },
    followUp: ['How do I file a dispute?', 'Why did I receive a challan?']
  },
  [INTENTS.PAYMENT_STATUS]: {
    title: '✅ Payment Status & Receipt',
    text: 'After successful payment, your violation status changes to "Paid" and you receive an official receipt.',
    steps: [
      'Go to Payment History section',
      'Find your payment transaction',
      'Download E-Challan PDF receipt',
      'Receipt includes transaction ID and payment proof'
    ],
    links: { 'Payment History': '/citizen/payments' },
    followUp: ['How can I pay my fine?', 'View my violations']
  },
  [INTENTS.LATE_PAYMENT]: {
    title: '⏰ Late Payment & Fees',
    text: 'If payment is not made by the due date, late fees will be automatically applied to your fine amount.',
    steps: [
      'Check due date on violation details',
      'Late fee percentage varies by violation type',
      'You can still pay after due date',
      'Total amount includes original fine + late fee'
    ],
    links: { 'View My Violations': '/citizen/violations' },
    followUp: ['How can I pay my fine?', 'Is payment safe?']
  },
  [INTENTS.TRAFFIC_RULES]: {
    title: '📚 Traffic Rules & Guidelines',
    text: 'Understanding traffic rules helps prevent violations and ensures road safety for everyone.',
    steps: null,
    links: { 'View Complete Traffic Rules': '/citizen/rules' },
    followUp: ['Why did I receive a challan?', 'What is AI TrafficCam?']
  },
  [INTENTS.SYSTEM_INFO]: {
    title: 'ℹ️ About AI TrafficCam System',
    text: 'AI TrafficCam is an automated traffic enforcement system operated by authorized traffic authorities. It uses AI-powered cameras to detect violations like signal jumping, speeding, helmet violations, and more.',
    steps: [
      'Cameras monitor roads 24/7',
      'AI detects potential violations',
      'Officials review and verify',
      'Challans issued to registered owners',
      'Citizens can pay online or dispute'
    ],
    links: { 'Traffic Rules': '/citizen/rules' },
    followUp: ['Why did I receive a challan?', 'How can I pay?', 'Who operates this?']
  },
  [INTENTS.DISPUTE_STATUS]: {
    title: '📊 Dispute Review Status',
    text: 'Once you file a dispute, it is reviewed by authorized traffic officials. You will receive notifications about the progress.',
    steps: [
      'Dispute submitted - review pending',
      'Under review by traffic official',
      'Decision made (approved or rejected)',
      'Notification sent to registered email/phone'
    ],
    links: { 'View My Violations': '/citizen/violations' },
    followUp: ['How do I file a dispute?', 'How long does review take?']
  },
  [INTENTS.CONTACT]: {
    title: '📞 Contact & Support',
    text: 'For urgent matters, please contact your local traffic police station. For system-related queries, use this chat or check your profile for contact details.',
    steps: null,
    links: { 'My Profile': '/citizen/profile' },
    followUp: ['What is AI TrafficCam?', 'How do I file a dispute?']
  }
}

// KEYWORD MAPPING - Maps keywords/phrases to intents
// This is the core NLP logic - simple but reliable
const KEYWORD_INTENT_MAP = [
  // Greetings
  { keywords: ['hi', 'hello', 'hey', 'greetings', 'good morning', 'good afternoon'], intent: INTENTS.GREETING },
  
  // Why Challan
  { keywords: ['why challan', 'why fine', 'why i got', 'received challan', 'got fine', 'why violation', 'challan received'], intent: INTENTS.WHY_CHALLAN },
  
  // Payment
  { keywords: ['pay fine', 'pay challan', 'payment', 'how to pay', 'how can i pay', 'pay online', 'make payment'], intent: INTENTS.PAY_FINE },
  { keywords: ['payment safe', 'secure payment', 'payment security', 'safe to pay'], intent: INTENTS.PAYMENT_STATUS },
  { keywords: ['late fee', 'late payment', 'missed deadline', 'overdue', "didn't pay", "don't pay"], intent: INTENTS.LATE_PAYMENT },
  
  // Disputes
  { keywords: ['file dispute', 'dispute challan', 'dispute fine', 'challenge', 'wrong challan', 'incorrect'], intent: INTENTS.FILE_DISPUTE },
  { keywords: ['ai wrong', 'ai mistake', 'ai error', 'detection wrong', 'not my fault'], intent: INTENTS.AI_WRONG },
  { keywords: ['dispute status', 'dispute review', 'after dispute', 'dispute pending'], intent: INTENTS.DISPUTE_STATUS },
  
  // Evidence
  { keywords: ['proof', 'evidence', 'see photo', 'see video', 'show proof', 'view evidence'], intent: INTENTS.VIEW_EVIDENCE },
  
  // Rules
  { keywords: ['traffic rule', 'rules', 'guidelines', 'regulations', 'what rules'], intent: INTENTS.TRAFFIC_RULES },
  
  // System
  { keywords: ['what is', 'system info', 'how works', 'who operates', 'about system'], intent: INTENTS.SYSTEM_INFO },
]

/**
 * CONTEXT-AWARE RESPONSE GENERATOR
 * Adapts responses based on user's real data
 * @param {string} intent - The detected intent
 * @param {object} userData - User's violations, payments, disputes
 * @param {object} sessionContext - Current session memory
 * @returns {object} Personalized response with smart actions
 */
function generateContextAwareResponse(intent, userData, sessionContext) {
  const { violations = [], hasActiveDisputes = false } = userData
  const pendingViolations = violations.filter(v => v.status === 'issued' || v.status === 'pending_review')
  const latestViolation = pendingViolations[0]
  
  // Base responses
  const responses = {
    [INTENTS.GREETING]: {
      title: '👋 Welcome to Traffic Help',
      text: sessionContext.lastIntent 
        ? 'Welcome back. How else can I assist you today?'
        : 'I can help you with violations, payments, disputes, and general queries about the traffic enforcement system.',
      context: null,
      smartActions: [
        { label: 'View My Violations', url: '/citizen/violations', icon: 'view' },
        { label: 'Traffic Rules', url: '/citizen/rules', icon: 'rules' },
        { label: 'Payment History', url: '/citizen/payments', icon: 'payment' }
      ]
    },
    [INTENTS.WHY_CHALLAN]: {
      title: '📋 Why You Received a Challan',
      text: 'A challan (e-challan) is issued when our system identifies a traffic rule violation. Every violation is verified by authorized traffic officials before being issued.',
      context: pendingViolations.length > 0 
        ? `You currently have ${pendingViolations.length} pending ${pendingViolations.length === 1 ? 'violation' : 'violations'}. ${latestViolation ? `The latest is for **${latestViolation.violationType?.replace(/_/g, ' ')}** dated **${new Date(latestViolation.createdAt).toLocaleDateString()}**.` : ''}`
        : 'You currently have no pending violations. If you receive a new challan, you will be notified via email and SMS.',
      steps: [
        'Camera captures traffic violation',
        'System analyzes multiple frames for accuracy',
        'Traffic official reviews and verifies',
        'Challan is issued to registered owner',
        'Evidence is available for review'
      ],
      smartActions: pendingViolations.length > 0 
        ? [
            { label: 'View My Violations', url: '/citizen/violations', icon: 'view' },
            { label: 'View Evidence', url: `/citizen/violations/${latestViolation?.id}`, icon: 'evidence' },
            { label: 'Traffic Rules', url: '/citizen/rules', icon: 'rules' }
          ]
        : [
            { label: 'View My Violations', url: '/citizen/violations', icon: 'view' },
            { label: 'Traffic Rules', url: '/citizen/rules', icon: 'rules' }
          ]
    },
    [INTENTS.PAY_FINE]: {
      title: '💳 How to Pay Your Traffic Fine',
      text: 'You can pay your challan securely through the portal in just a few simple steps.',
      context: pendingViolations.length > 0
        ? `You have **${pendingViolations.length} pending ${pendingViolations.length === 1 ? 'challan' : 'challans'}** ready for payment. ${latestViolation ? `Latest fine: **₹${latestViolation.fineAmount || 'TBD'}** for ${latestViolation.violationType?.replace(/_/g, ' ')}.` : ''}`
        : 'You currently have no pending payments. All your violations are either paid or under dispute review.',
      steps: [
        'Go to My Violations section',
        'Select the violation with status "Issued"',
        'Click "Pay Now" button',
        'Complete payment using UPI, Card, or Net Banking',
        'Download E-Challan PDF as proof of payment'
      ],
      smartActions: pendingViolations.length > 0
        ? [
            { label: 'Pay Now', url: '/citizen/violations', icon: 'payment' },
            { label: 'View Violation Details', url: `/citizen/violations/${latestViolation?.id}`, icon: 'view' },
            { label: 'Payment History', url: '/citizen/payments', icon: 'history' }
          ]
        : [
            { label: 'View My Violations', url: '/citizen/violations', icon: 'view' },
            { label: 'Payment History', url: '/citizen/payments', icon: 'history' }
          ]
    },
    [INTENTS.FILE_DISPUTE]: {
      title: '📝 How to File a Dispute',
      text: hasActiveDisputes
        ? 'You already have an active dispute under review. Payment is paused during the review period.'
        : 'If you believe a challan was issued incorrectly, you can file a dispute. Payment is paused during review.',
      context: hasActiveDisputes
        ? 'A dispute is currently **under review** by traffic officials. You will be notified of the decision via email and SMS.'
        : pendingViolations.length > 0
          ? `You have ${pendingViolations.length} ${pendingViolations.length === 1 ? 'violation' : 'violations'} available for dispute. Review the evidence before filing.`
          : 'You currently have no violations available for dispute.',
      steps: hasActiveDisputes ? null : [
        'Open the violation details page',
        'Review evidence carefully',
        'Click "File Dispute" button',
        'Select dispute reason from dropdown',
        'Provide detailed explanation',
        'Attach supporting documents (optional)',
        'Submit for official review'
      ],
      smartActions: hasActiveDisputes
        ? [
            { label: 'View Dispute Status', url: '/citizen/violations', icon: 'view' },
            { label: 'Contact Support', url: '/citizen/profile', icon: 'contact' }
          ]
        : [
            { label: 'View My Violations', url: '/citizen/violations', icon: 'view' },
            { label: 'View Evidence', url: `/citizen/violations/${latestViolation?.id}`, icon: 'evidence' },
            { label: 'Traffic Rules', url: '/citizen/rules', icon: 'rules' }
          ]
    },
    [INTENTS.AI_WRONG]: {
      title: '⚠️ Reporting Detection Errors',
      text: 'All detections are reviewed by traffic officials before challans are issued. If you believe there is an error, you can file a dispute with supporting evidence.',
      context: pendingViolations.length > 0
        ? 'Please review the photographic or video evidence before filing a dispute. Clear evidence will strengthen your case.'
        : null,
      steps: [
        'Review the violation evidence carefully',
        'Check timestamp, location, and vehicle details',
        'If error is clear, file a formal dispute',
        'Provide detailed explanation',
        'Attach any supporting documents',
        'Traffic officials will review your case'
      ],
      smartActions: [
        { label: 'View Evidence', url: `/citizen/violations/${latestViolation?.id}`, icon: 'evidence' },
        { label: 'File Dispute', url: '/citizen/violations', icon: 'dispute' },
        { label: 'Contact Support', url: '/citizen/profile', icon: 'contact' }
      ]
    },
    [INTENTS.VIEW_EVIDENCE]: {
      title: '🔍 Viewing Violation Evidence',
      text: 'Complete photographic or video evidence is available for every violation issued.',
      context: pendingViolations.length > 0
        ? `Evidence is available for all your ${pendingViolations.length} pending ${pendingViolations.length === 1 ? 'violation' : 'violations'}. Each includes timestamp, location, and vehicle details.`
        : 'Evidence is retained for all historical violations. You can access them from your violation history.',
      steps: [
        'Go to My Violations',
        'Click on the violation you want to review',
        'View evidence images or video clips',
        'Check timestamp, location, and vehicle details',
        'Download evidence if needed'
      ],
      smartActions: [
        { label: 'View Violations', url: '/citizen/violations', icon: 'view' },
        { label: 'File Dispute', url: '/citizen/violations', icon: 'dispute' }
      ]
    },
    [INTENTS.PAYMENT_STATUS]: {
      title: '✅ Payment Security & Status',
      text: 'All payments are processed securely through encrypted payment gateways. Your financial information is never stored on our servers.',
      context: 'After successful payment, your violation status changes to "Paid" and you receive an official receipt immediately.',
      steps: [
        'Payment gateway uses bank-grade encryption',
        'No card details stored on our system',
        'Instant receipt generation',
        'Email and SMS confirmation sent',
        'E-Challan PDF available for download'
      ],
      smartActions: [
        { label: 'Payment History', url: '/citizen/payments', icon: 'history' },
        { label: 'Pay Pending Fines', url: '/citizen/violations', icon: 'payment' }
      ]
    },
    [INTENTS.LATE_PAYMENT]: {
      title: '⏰ Late Payment & Fees',
      text: 'If payment is not made by the due date, late fees will be automatically applied to your fine amount.',
      context: pendingViolations.some(v => new Date(v.dueDate) < new Date())
        ? '**Important:** Some of your violations have crossed the due date. Late fees may have been applied.'
        : 'Pay before the due date to avoid late fees. Due dates are clearly shown on each violation.',
      steps: [
        'Check due date on violation details',
        'Late fee percentage varies by violation type',
        'You can still pay after due date',
        'Total amount includes original fine + late fee',
        'Payment receipt shows breakdown'
      ],
      smartActions: [
        { label: 'Pay Now', url: '/citizen/violations', icon: 'payment' },
        { label: 'View Due Dates', url: '/citizen/violations', icon: 'view' }
      ]
    },
    [INTENTS.TRAFFIC_RULES]: {
      title: '📚 Traffic Rules & Guidelines',
      text: 'Understanding traffic rules helps prevent violations and ensures road safety for everyone.',
      context: latestViolation
        ? `Related to your recent violation (${latestViolation.violationType?.replace(/_/g, ' ')}), please review the relevant section in our comprehensive traffic rules guide.`
        : null,
      steps: null,
      smartActions: [
        { label: 'View All Traffic Rules', url: '/citizen/rules', icon: 'rules' },
        { label: 'My Violations', url: '/citizen/violations', icon: 'view' }
      ]
    },
    [INTENTS.SYSTEM_INFO]: {
      title: 'ℹ️ About AI TrafficCam System',
      text: 'AI TrafficCam is an automated traffic enforcement system operated by authorized traffic authorities. The system uses advanced cameras to detect violations like signal jumping, speeding, helmet violations, and more.',
      context: 'All violations are reviewed by traffic officials before being issued. The system helps maintain road safety and reduces manual enforcement burden.',
      steps: [
        'Cameras monitor roads 24/7',
        'System analyzes traffic patterns',
        'Officials review and verify detections',
        'Challans issued to registered owners',
        'Citizens can pay online or dispute'
      ],
      smartActions: [
        { label: 'Traffic Rules', url: '/citizen/rules', icon: 'rules' },
        { label: 'My Violations', url: '/citizen/violations', icon: 'view' }
      ]
    },
    [INTENTS.DISPUTE_STATUS]: {
      title: '📊 Dispute Review Process',
      text: 'Once you file a dispute, it is reviewed by authorized traffic officials. You will receive notifications about the progress.',
      context: hasActiveDisputes
        ? 'Your dispute is currently **under investigation**. Payment is paused until the review is complete.'
        : 'Dispute reviews typically take 7-14 business days. You will be notified at every stage.',
      steps: [
        'Dispute submitted - review pending',
        'Under review by traffic official',
        'Decision made (approved or rejected)',
        'Notification sent to registered email/phone',
        'If approved, challan is dismissed'
      ],
      smartActions: [
        { label: 'View My Violations', url: '/citizen/violations', icon: 'view' },
        { label: 'Contact Support', url: '/citizen/profile', icon: 'contact' }
      ]
    },
    [INTENTS.CONTACT]: {
      title: '📞 Contact & Support',
      text: 'For urgent matters, please contact your local traffic police station. For system-related queries, use this chat or check your profile for contact details.',
      context: 'Support desk hours: Monday-Friday, 9:00 AM - 6:00 PM',
      steps: null,
      smartActions: [
        { label: 'My Profile', url: '/citizen/profile', icon: 'profile' },
        { label: 'View Violations', url: '/citizen/violations', icon: 'view' }
      ]
    }
  }

  return responses[intent] || null
}

function HelpChat() {
  const { user } = useAuth()
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      intent: INTENTS.GREETING,
      timestamp: new Date()
    }
  ])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [showQuickActions, setShowQuickActions] = useState(true)
  const [sessionContext, setSessionContext] = useState({
    lastIntent: null,
    intentCount: {},
    needsEscalation: false
  })
  const messagesEndRef = useRef(null)

  // Fetch user's violations data for context-aware responses
  const { data: violationsData } = useQuery({
    queryKey: ['violations', user?.id],
    queryFn: async () => {
      const response = await violationAPI.getMyViolations()
      return response.data.data.violations || []
    },
    enabled: !!user,
    staleTime: 30000 // 30 seconds
  })

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Prepare user data for context-aware responses
  const userData = {
    violations: violationsData || [],
    hasActiveDisputes: violationsData?.some(v => v.disputes?.some(d => d.status === 'pending' || d.status === 'under_review')) || false
  }

  // Quick action buttons - these ALWAYS work by directly calling intents
  const quickActions = [
    { id: 'why-challan', label: 'Why did I receive a challan?', icon: AlertCircle, intent: INTENTS.WHY_CHALLAN },
    { id: 'pay', label: 'How can I pay my fine?', icon: DollarSign, intent: INTENTS.PAY_FINE },
    { id: 'dispute', label: 'How do I file a dispute?', icon: FileText, intent: INTENTS.FILE_DISPUTE },
    { id: 'wrong', label: 'What if AI is wrong?', icon: HelpCircle, intent: INTENTS.AI_WRONG },
    { id: 'rules', label: 'Show traffic rules', icon: BookOpen, intent: INTENTS.TRAFFIC_RULES }
  ]

  /**
   * INTENT DETECTION ENGINE
   * Uses keyword matching with synonyms for reliable intent classification
   */
  const detectIntent = (text) => {
    const lowerText = text.toLowerCase().trim()
    
    // Check each keyword mapping
    for (const mapping of KEYWORD_INTENT_MAP) {
      for (const keyword of mapping.keywords) {
        if (lowerText.includes(keyword)) {
          return mapping.intent
        }
      }
    }
    
    return null // No intent matched
  }

  /**
   * QUICK ACTION HANDLER
   * Bypasses NLP - directly triggers intent
   */
  const handleQuickAction = (action) => {
    setShowQuickActions(false)
    handleSendMessage(action.label, action.intent)
  }

  /**
   * MESSAGE SENDER (ENHANCED WITH CONTEXT)
   * Handles user input, bot response, intent detection, and session tracking
   */
  const handleSendMessage = (text = inputValue, forcedIntent = null) => {
    if (!text.trim()) return

    // Add user message
    const userMessage = {
      id: messages.length + 1,
      type: 'user',
      text: text,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsTyping(true)
    setShowQuickActions(false)

    // Simulate realistic typing delay
    setTimeout(() => {
      // Detect intent (or use forced intent from quick action)
      const detectedIntent = forcedIntent || detectIntent(text)
      
      // Update session context - track intent frequency for escalation
      setSessionContext(prev => {
        const intentCount = { ...prev.intentCount }
        if (detectedIntent) {
          intentCount[detectedIntent] = (intentCount[detectedIntent] || 0) + 1
        }
        
        // Check if user needs escalation (same intent 3+ times)
        const needsEscalation = Object.values(intentCount).some(count => count >= 3)
        
        return {
          lastIntent: detectedIntent,
          intentCount,
          needsEscalation
        }
      })
      
      // Create bot message with intent
      const botMessage = {
        id: messages.length + 2,
        type: 'bot',
        intent: detectedIntent || 'FALLBACK',
        timestamp: new Date()
      }
      
      setMessages(prev => [...prev, botMessage])
      setIsTyping(false)
    }, 600)
  }

  const handleFollowUp = (question) => {
    handleSendMessage(question)
  }

  const handleSmartAction = (url) => {
    window.location.href = url
  }

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }

  /**
   * RENDER BOT MESSAGE (ENHANCED WITH CONTEXT)
   * Displays structured, personalized response based on intent and user data
   */
  const renderBotMessage = (message) => {
    // Generate context-aware response
    const response = generateContextAwareResponse(message.intent, userData, sessionContext)
    
    // Fallback for unrecognized input
    if (!response) {
      return (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed">
            I'm here to help 👍
          </p>
          <p className="text-sm text-gray-700">
            Please choose one of the topics below or ask in a simple sentence.
          </p>
          <div className="pt-2 space-y-2">
            {quickActions.slice(0, 3).map((action, idx) => (
              <button
                key={idx}
                onClick={() => handleQuickAction(action)}
                className="block w-full text-left px-3 py-2 text-xs bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 text-blue-900 transition-colors font-medium"
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )
    }

    return (
      <div className="space-y-3">
        {/* Title */}
        <p className="text-sm font-semibold text-gray-900">{response.title}</p>
        
        {/* Main text */}
        <p className="text-sm leading-relaxed text-gray-700">{response.text}</p>
        
        {/* Context-aware personalized message */}
        {response.context && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p 
              className="text-sm text-blue-900"
              dangerouslySetInnerHTML={{ 
                __html: response.context.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') 
              }}
            />
          </div>
        )}
        
        {/* Steps (if any) */}
        {response.steps && response.steps.length > 0 && (
          <ol className="text-sm space-y-1.5 mt-3">
            {response.steps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold">
                  {idx + 1}
                </span>
                <span className="text-gray-700 pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        )}
        
        {/* Smart Action Buttons (NEW) */}
        {response.smartActions && response.smartActions.length > 0 && (
          <div className="mt-4 pt-3 border-t border-gray-200">
            <p className="text-xs font-medium text-gray-600 mb-2">Quick Actions:</p>
            <div className="flex flex-wrap gap-2">
              {response.smartActions.map((action, idx) => (
                <a
                  key={idx}
                  href={action.url}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-xs font-medium transition-colors shadow-sm"
                >
                  {action.icon === 'view' && <ExternalLink className="w-3.5 h-3.5" />}
                  {action.icon === 'payment' && <DollarSign className="w-3.5 h-3.5" />}
                  {action.icon === 'evidence' && <AlertCircle className="w-3.5 h-3.5" />}
                  {action.icon === 'dispute' && <FileText className="w-3.5 h-3.5" />}
                  {action.icon === 'rules' && <BookOpen className="w-3.5 h-3.5" />}
                  {action.icon === 'contact' && <Mail className="w-3.5 h-3.5" />}
                  {action.icon === 'history' && <Clock className="w-3.5 h-3.5" />}
                  {action.label}
                </a>
              ))}
            </div>
          </div>
        )}
        
        {/* Escalation to Human Support (if needed) */}
        {sessionContext.needsEscalation && (
          <div className="mt-4 pt-3 border-t border-amber-200 bg-amber-50 rounded-lg p-3">
            <p className="text-sm font-medium text-amber-900 mb-2">Need further assistance?</p>
            <p className="text-xs text-amber-800 mb-3">
              You can contact the traffic support desk for personalized help.
            </p>
            <div className="space-y-1.5 text-xs text-amber-900">
              <p>📧 Email: <strong>support@aitrafficcam.gov.in</strong></p>
              <p>📞 Hours: Monday-Friday, 9:00 AM - 6:00 PM</p>
              <p>🎫 Reference your violation ID for faster resolution</p>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-5 text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-semibold">Traffic Help Assistant</h1>
              <p className="text-sm text-blue-100">Get help with violations, payments, and disputes</p>
            </div>
          </div>
        </div>

        {/* Quick Actions - Sticky until first valid answer */}
        {showQuickActions && (
          <div className="p-4 bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
            <p className="text-xs font-medium text-gray-700 mb-3">Choose a topic to get started:</p>
            <div className="flex flex-wrap gap-2">
              {quickActions.map((action) => (
                <button
                  key={action.id}
                  onClick={() => handleQuickAction(action)}
                  className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors text-sm font-medium text-gray-700 shadow-sm"
                >
                  <action.icon className="w-4 h-4" />
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat Messages */}
        <div className="h-[500px] overflow-y-auto p-5 space-y-4 bg-gray-50">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}
            >
              <div className={`flex items-start gap-3 max-w-[90%] ${message.type === 'user' ? 'flex-row-reverse' : ''}`}>
                {/* Avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  message.type === 'bot' 
                    ? 'bg-blue-100 text-blue-600' 
                    : 'bg-gray-700 text-white'
                }`}>
                  {message.type === 'bot' ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
                </div>

                {/* Message Content */}
                <div className="flex-1 min-w-0">
                  <div className={`rounded-lg p-4 ${
                    message.type === 'bot'
                      ? 'bg-white border border-gray-200 shadow-sm'
                      : 'bg-blue-600 text-white'
                  }`}>
                    {message.type === 'bot' ? (
                      renderBotMessage(message)
                    ) : (
                      <p className="text-sm leading-relaxed">{message.text}</p>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1.5 px-1">{formatTime(message.timestamp)}</p>
                </div>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex justify-start animate-fadeIn">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-gray-200">
          <div className="flex gap-3">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !isTyping && handleSendMessage()}
              placeholder="Type your question here..."
              disabled={isTyping}
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={!inputValue.trim() || isTyping}
              className="px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2 font-medium shadow-sm"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            💡 Ask questions like "how to pay" or "file dispute" or use quick topics above
          </p>
        </div>
      </div>

      {/* Info Footer */}
      <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-900 leading-relaxed mb-2">
          <strong>ℹ️ Note:</strong> This assistant provides general information about the system. 
          For specific case-related queries or urgent matters, please contact traffic authorities directly.
        </p>
        <div className="flex items-center justify-center gap-4 mt-3 text-xs text-blue-700">
          <Link to="/privacy-policy" className="hover:underline">Privacy Policy</Link>
          <span>•</span>
          <Link to="/terms-of-service" className="hover:underline">Terms of Service</Link>
        </div>
      </div>
    </div>
  )
}

export default HelpChat
