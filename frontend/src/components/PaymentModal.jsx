import { useState } from 'react'
import { X, CreditCard, Smartphone, Building2, ArrowLeft, Lock, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

const PaymentModal = ({ isOpen, onClose, violation, onPaymentSuccess }) => {
  const [step, setStep] = useState(1) // 1: Method, 2: Details, 3: Processing, 4: Success
  const [paymentMethod, setPaymentMethod] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  
  // Form data
  const [cardData, setCardData] = useState({
    cardNumber: '',
    cardName: '',
    expiry: '',
    cvv: ''
  })
  const [upiId, setUpiId] = useState('')
  const [selectedBank, setSelectedBank] = useState('')

  const paymentMethods = [
    { id: 'card', name: 'Credit / Debit Card', icon: CreditCard, popular: true },
    { id: 'upi', name: 'UPI', icon: Smartphone, popular: true },
    { id: 'netbanking', name: 'Net Banking', icon: Building2, popular: false }
  ]

  const banks = [
    'State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank',
    'Punjab National Bank', 'Bank of Baroda', 'Canara Bank', 'Union Bank'
  ]

  const handleMethodSelect = (method) => {
    setPaymentMethod(method)
    setStep(2)
  }

  const validateCardNumber = (number) => {
    return /^\d{16}$/.test(number.replace(/\s/g, ''))
  }

  const validateExpiry = (expiry) => {
    return /^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)
  }

  const validateCVV = (cvv) => {
    return /^\d{3,4}$/.test(cvv)
  }

  const validateUPI = (upi) => {
    return /^[\w.-]+@[\w.-]+$/.test(upi)
  }

  const handlePayment = async () => {
    // Validation
    if (paymentMethod === 'card') {
      if (!validateCardNumber(cardData.cardNumber)) {
        toast.error('Invalid card number')
        return
      }
      if (!cardData.cardName.trim()) {
        toast.error('Card name is required')
        return
      }
      if (!validateExpiry(cardData.expiry)) {
        toast.error('Invalid expiry date (MM/YY)')
        return
      }
      if (!validateCVV(cardData.cvv)) {
        toast.error('Invalid CVV')
        return
      }
    } else if (paymentMethod === 'upi') {
      if (!validateUPI(upiId)) {
        toast.error('Invalid UPI ID')
        return
      }
    } else if (paymentMethod === 'netbanking') {
      if (!selectedBank) {
        toast.error('Please select a bank')
        return
      }
    }

    setIsProcessing(true)
    setStep(3)

    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Call the parent's payment handler with method details
      await onPaymentSuccess(paymentMethod, {
        card: paymentMethod === 'card' ? {
          last4: cardData.cardNumber.slice(-4),
          name: cardData.cardName
        } : null,
        upi: paymentMethod === 'upi' ? upiId : null,
        bank: paymentMethod === 'netbanking' ? selectedBank : null
      })

      setStep(4)
    } catch (error) {
      setIsProcessing(false)
      setStep(2)
      toast.error('Payment failed. Please try again.')
    }
  }

  const handleClose = () => {
    if (step === 3) return // Don't allow closing during processing
    setStep(1)
    setPaymentMethod(null)
    setCardData({ cardNumber: '', cardName: '', expiry: '', cvv: '' })
    setUpiId('')
    setSelectedBank('')
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white">
          <div className="flex items-center gap-2">
            {step > 1 && step < 4 && (
              <button
                onClick={() => step === 2 ? setStep(1) : null}
                className="p-1 hover:bg-gray-100 rounded"
                disabled={step === 3}
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <h3 className="text-lg font-semibold">
              {step === 1 && 'Choose Payment Method'}
              {step === 2 && `Enter ${paymentMethod === 'card' ? 'Card' : paymentMethod === 'upi' ? 'UPI' : 'Banking'} Details`}
              {step === 3 && 'Processing Payment'}
              {step === 4 && 'Payment Successful'}
            </h3>
          </div>
          {step !== 3 && (
            <button onClick={handleClose} className="p-1 hover:bg-gray-100 rounded">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Step 1: Method Selection */}
          {step === 1 && (
            <div className="space-y-3">
              <div className="bg-gray-50 p-4 rounded-lg mb-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-600">Challan Number</span>
                  <span className="font-semibold">{violation?.challanNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Amount to Pay</span>
                  <span className="text-2xl font-bold text-primary-600">₹{violation?.fineAmount}</span>
                </div>
              </div>

              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => handleMethodSelect(method.id)}
                  className="w-full p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary-100 rounded-lg group-hover:bg-primary-200">
                      <method.icon className="w-5 h-5 text-primary-600" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">{method.name}</div>
                      {method.popular && (
                        <div className="text-xs text-primary-600">Popular</div>
                      )}
                    </div>
                  </div>
                  <div className="text-gray-400">→</div>
                </button>
              ))}

              <div className="flex items-center gap-2 text-xs text-gray-500 mt-4">
                <Lock className="w-3 h-3" />
                <span>Secured by 256-bit SSL encryption</span>
              </div>
            </div>
          )}

          {/* Step 2: Payment Details */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Card Payment */}
              {paymentMethod === 'card' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-2">Card Number</label>
                    <input
                      type="text"
                      placeholder="1234 5678 9012 3456"
                      maxLength="19"
                      value={cardData.cardNumber}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\s/g, '').replace(/\D/g, '')
                        const formatted = value.match(/.{1,4}/g)?.join(' ') || value
                        setCardData({ ...cardData, cardNumber: formatted })
                      }}
                      className="input w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Name on Card</label>
                    <input
                      type="text"
                      placeholder="JOHN DOE"
                      value={cardData.cardName}
                      onChange={(e) => setCardData({ ...cardData, cardName: e.target.value.toUpperCase() })}
                      className="input w-full"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Expiry</label>
                      <input
                        type="text"
                        placeholder="MM/YY"
                        maxLength="5"
                        value={cardData.expiry}
                        onChange={(e) => {
                          let value = e.target.value.replace(/\D/g, '')
                          if (value.length >= 2) {
                            value = value.slice(0, 2) + '/' + value.slice(2, 4)
                          }
                          setCardData({ ...cardData, expiry: value })
                        }}
                        className="input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">CVV</label>
                      <input
                        type="password"
                        placeholder="123"
                        maxLength="4"
                        value={cardData.cvv}
                        onChange={(e) => setCardData({ ...cardData, cvv: e.target.value.replace(/\D/g, '') })}
                        className="input w-full"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* UPI Payment */}
              {paymentMethod === 'upi' && (
                <div>
                  <label className="block text-sm font-medium mb-2">UPI ID</label>
                  <input
                    type="text"
                    placeholder="yourname@upi"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value.toLowerCase())}
                    className="input w-full"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Enter your UPI ID (e.g., 9876543210@paytm, user@okaxis)
                  </p>
                </div>
              )}

              {/* Net Banking */}
              {paymentMethod === 'netbanking' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Select Bank</label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="input w-full"
                  >
                    <option value="">Choose your bank</option>
                    {banks.map((bank) => (
                      <option key={bank} value={bank}>{bank}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm">
                <div className="font-medium text-yellow-800 mb-1">Demo Mode</div>
                <div className="text-yellow-700">
                  This is a demonstration. No actual payment will be processed.
                </div>
              </div>

              <button
                onClick={handlePayment}
                disabled={isProcessing}
                className="btn-primary w-full py-3"
              >
                {isProcessing ? 'Processing...' : `Pay ₹${violation?.fineAmount}`}
              </button>
            </div>
          )}

          {/* Step 3: Processing */}
          {step === 3 && (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent mb-4"></div>
              <h4 className="text-lg font-semibold mb-2">Processing Payment</h4>
              <p className="text-gray-600">Please wait while we process your payment...</p>
              <p className="text-sm text-gray-500 mt-4">Do not close this window</p>
            </div>
          )}

          {/* Step 4: Success */}
          {step === 4 && (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-success-100 rounded-full mb-4">
                <CheckCircle className="w-10 h-10 text-success-600" />
              </div>
              <h4 className="text-xl font-semibold mb-2">Payment Successful!</h4>
              <p className="text-gray-600 mb-6">
                Your payment of <span className="font-semibold">₹{violation?.fineAmount}</span> has been processed.
              </p>
              <button
                onClick={handleClose}
                className="btn-primary w-full"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default PaymentModal
