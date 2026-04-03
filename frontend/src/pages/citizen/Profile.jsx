import { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useAuth } from '../../contexts/AuthContext'
import { userAPI } from '../../services/api'
import {
  User,
  Mail,
  Phone,
  MapPin,
  Camera,
  Lock,
  Save,
  Eye,
  EyeOff,
  Loader,
  Shield,
  Bell,
  CheckCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'

function Profile() {
  const { user, setUserProfile } = useAuth()
  const [activeTab, setActiveTab] = useState('profile')
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  })

  // Profile form
  const [profileData, setProfileData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || '',
    state: user?.state || '',
    pincode: user?.pincode || '',
  })

  // Sync profileData with user context when it updates
  useEffect(() => {
    console.log('👤 User context updated:', user)
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || '',
        state: user.state || '',
        pincode: user.pincode || '',
      })
    }
  }, [user])

  // Password form
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  // Notification settings
  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    smsAlerts: true,
    pushNotifications: true,
    violationAlerts: true,
    paymentReminders: true,
    disputeUpdates: true,
    marketingEmails: false,
  })

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      console.log('📤 Updating profile with data:', data)
      // Convert empty strings to null for optional fields
      const payload = {
        ...data,
        pincode: data.pincode || null,
        address: data.address || null,
        city: data.city || null,
        state: data.state || null,
        phone: data.phone || null
      }
      const response = await userAPI.updateProfile(payload)
      console.log('✅ Profile update FULL response:', response)
      console.log('✅ response.data:', response.data)
      console.log('✅ response.data.data:', response.data.data)
      // Backend returns: { success, message, data: { user: {...} } }
      return response.data.data.user
    },
    onSuccess: (data) => {
      try {
        console.log('✅ Profile updated, user data received:', data)
        console.log('✅ User role:', data?.role)
        console.log('✅ User id:', data?.id)
        console.log('✅ Full user data keys:', Object.keys(data || {}))
        
        if (!data) {
          throw new Error('Profile update returned no data')
        }
        
        if (!data.role) {
          console.error('❌ WARNING: Profile update response missing role field!')
          console.error('   Available fields:', Object.keys(data))
        }
        
        setUserProfile(data)
        console.log('✅ Local user state updated, UI should now reflect changes')
        toast.success('Profile updated successfully!')
      } catch (error) {
        console.error('❌ Error in profile update success handler:', error)
        toast.error('Profile saved but failed to update UI. Please refresh the page.')
      }
    },
    onError: (error) => {
      console.error('❌ Profile update failed:', error.response?.data)
      // Show specific field validation errors
      if (error.response?.data?.error?.details?.length) {
        error.response.data.error.details.forEach(detail => {
          toast.error(`${detail.field}: ${detail.message}`)
        })
      } else {
        const message = error.response?.data?.message || error.response?.data?.error?.message || 'Failed to update profile'
        toast.error(message)
      }
    },
  })

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: async (data) => {
      const response = await userAPI.changePassword(data)
      return response.data
    },
    onSuccess: () => {
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
      toast.success('Password changed successfully!')
    },
    onError: (error) => {
      // Show specific field validation errors
      if (error.response?.data?.error?.details?.length) {
        error.response.data.error.details.forEach(detail => {
          toast.error(`${detail.field}: ${detail.message}`)
        })
      } else {
        const message = error.response?.data?.message || error.response?.data?.error?.message || 'Failed to change password'
        toast.error(message)
      }
    },
  })

  // Save notifications mutation
  const saveNotificationsMutation = useMutation({
    mutationFn: async (data) => {
      const response = await userAPI.updateNotifications(data)
      return response.data
    },
    onSuccess: () => {
      toast.success('Notification preferences saved!')
    },
    onError: (error) => {
      // Show specific field validation errors
      if (error.response?.data?.error?.details?.length) {
        error.response.data.error.details.forEach(detail => {
          toast.error(`${detail.field}: ${detail.message}`)
        })
      } else {
        const message = error.response?.data?.message || error.response?.data?.error?.message || 'Failed to save preferences'
        toast.error(message)
      }
    },
  })

  const handleProfileSubmit = (e) => {
    e.preventDefault()
    // Remove email from profileData as it's not editable
    const { email, ...updateData } = profileData
    updateProfileMutation.mutate(updateData)
  }

  const handlePasswordSubmit = (e) => {
    e.preventDefault()
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    
    if (passwordData.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }

    changePasswordMutation.mutate({
      currentPassword: passwordData.currentPassword,
      newPassword: passwordData.newPassword,
    })
  }

  const handleNotificationsSave = () => {
    saveNotificationsMutation.mutate(notifications)
  }

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ]

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Account Settings</h1>

      <div className="grid grid-cols-12 gap-6">
        {/* Sidebar */}
        <div className="col-span-12 md:col-span-3">
          <div className="card p-4">
            {/* Avatar */}
            <div className="text-center mb-6">
              <div className="relative inline-block">
                <div className="w-24 h-24 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 text-3xl font-bold">
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </div>
                <button className="absolute bottom-0 right-0 w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-primary-700">
                  <Camera className="w-4 h-4" />
                </button>
              </div>
              <h3 className="font-semibold text-gray-900 mt-3">
                {user?.firstName} {user?.lastName}
              </h3>
              <p className="text-sm text-gray-500">{user?.email}</p>
            </div>

            {/* Tabs */}
            <nav className="space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-50 text-primary-600'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <tab.icon className="w-5 h-5" />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="col-span-12 md:col-span-9">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <form onSubmit={handleProfileSubmit} className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">
                Personal Information
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">First Name</label>
                  <div className="input-group">
                    <User className="input-icon" />
                    <input
                      type="text"
                      value={profileData.firstName}
                      onChange={(e) => setProfileData({ ...profileData, firstName: e.target.value })}
                      className="input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Last Name</label>
                  <div className="input-group">
                    <User className="input-icon" />
                    <input
                      type="text"
                      value={profileData.lastName}
                      onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
                      className="input pl-10"
                    />
                  </div>
                </div>

                <div className="col-span-2">
                  <label className="label">Email Address</label>
                  <div className="input-group">
                    <Mail className="input-icon" />
                    <input
                      type="email"
                      value={profileData.email}
                      disabled
                      className="input pl-10 bg-gray-100 cursor-not-allowed"
                      title="Email cannot be changed"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Email address cannot be changed</p>
                </div>

                <div className="col-span-2">
                  <label className="label">Phone Number</label>
                  <div className="input-group">
                    <Phone className="input-icon" />
                    <input
                      type="tel"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      className="input pl-10"
                    />
                  </div>
                </div>
              </div>

              <h3 className="text-md font-semibold text-gray-900 mt-8 mb-4">
                Address Information
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="label">Street Address</label>
                  <div className="input-group">
                    <MapPin className="input-icon" />
                    <input
                      type="text"
                      value={profileData.address}
                      onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                      className="input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">City</label>
                  <div className="input-group">
                    <MapPin className="input-icon" />
                    <input
                      type="text"
                      value={profileData.city}
                      onChange={(e) => setProfileData({ ...profileData, city: e.target.value })}
                      className="input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">State</label>
                  <div className="input-group">
                    <MapPin className="input-icon" />
                    <select
                      value={profileData.state}
                      onChange={(e) => setProfileData({ ...profileData, state: e.target.value })}
                      className="input pl-10"
                    >
                      <option value="">Select State</option>
                      <option value="Andhra Pradesh">Andhra Pradesh</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Gujarat">Gujarat</option>
                      <option value="Karnataka">Karnataka</option>
                      <option value="Maharashtra">Maharashtra</option>
                      <option value="Tamil Nadu">Tamil Nadu</option>
                      <option value="Telangana">Telangana</option>
                      <option value="Uttar Pradesh">Uttar Pradesh</option>
                      <option value="West Bengal">West Bengal</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="label">PIN Code</label>
                  <div className="input-group">
                    <MapPin className="input-icon" />
                    <input
                      type="text"
                      value={profileData.pincode}
                      onChange={(e) => setProfileData({ ...profileData, pincode: e.target.value })}
                      className="input pl-10"
                      maxLength={6}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  className="btn-primary"
                >
                  {updateProfileMutation.isPending ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <form onSubmit={handlePasswordSubmit} className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">
                Change Password
              </h2>

              <div className="space-y-4 max-w-md">
                <div>
                  <label className="label">Current Password</label>
                  <div className="input-group">
                    <Lock className="input-icon" />
                    <input
                      type={showPassword.current ? 'text' : 'password'}
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      className="input pl-10 pr-10"
                      placeholder="Enter current password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword({ ...showPassword, current: !showPassword.current })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showPassword.current ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="label">New Password</label>
                  <div className="input-group">
                    <Lock className="input-icon" />
                    <input
                      type={showPassword.new ? 'text' : 'password'}
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      className="input pl-10 pr-10"
                      placeholder="Enter new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword({ ...showPassword, new: !showPassword.new })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showPassword.new ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="label">Confirm New Password</label>
                  <div className="input-group">
                    <Lock className="input-icon" />
                    <input
                      type={showPassword.confirm ? 'text' : 'password'}
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      className="input pl-10 pr-10"
                      placeholder="Confirm new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword({ ...showPassword, confirm: !showPassword.confirm })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showPassword.confirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Password Requirements */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">Password Requirements:</p>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li className="flex items-center gap-2">
                      <CheckCircle className={`w-4 h-4 ${passwordData.newPassword.length >= 8 ? 'text-success-500' : 'text-gray-300'}`} />
                      At least 8 characters
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className={`w-4 h-4 ${/[A-Z]/.test(passwordData.newPassword) ? 'text-success-500' : 'text-gray-300'}`} />
                      One uppercase letter
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className={`w-4 h-4 ${/[0-9]/.test(passwordData.newPassword) ? 'text-success-500' : 'text-gray-300'}`} />
                      One number
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className={`w-4 h-4 ${/[!@#$%^&*]/.test(passwordData.newPassword) ? 'text-success-500' : 'text-gray-300'}`} />
                      One special character (!@#$%^&*)
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button
                  type="submit"
                  disabled={changePasswordMutation.isPending}
                  className="btn-primary"
                >
                  {changePasswordMutation.isPending ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 mr-2" />
                      Update Password
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">
                Notification Preferences
              </h2>

              <div className="space-y-6">
                <div>
                  <h3 className="font-medium text-gray-900 mb-3">Delivery Methods</h3>
                  <div className="space-y-3">
                    {[
                      { key: 'emailAlerts', label: 'Email Alerts', desc: 'Receive notifications via email' },
                      { key: 'smsAlerts', label: 'SMS Alerts', desc: 'Receive notifications via SMS' },
                      { key: 'pushNotifications', label: 'Push Notifications', desc: 'Browser push notifications' },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">{item.label}</p>
                          <p className="text-sm text-gray-500">{item.desc}</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={notifications[item.key]}
                            onChange={(e) => setNotifications({ ...notifications, [item.key]: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-medium text-gray-900 mb-3">Notification Types</h3>
                  <div className="space-y-3">
                    {[
                      { key: 'violationAlerts', label: 'Violation Alerts', desc: 'New violations and challans' },
                      { key: 'paymentReminders', label: 'Payment Reminders', desc: 'Payment due date reminders' },
                      { key: 'disputeUpdates', label: 'Dispute Updates', desc: 'Status updates on disputes' },
                      { key: 'marketingEmails', label: 'Marketing Emails', desc: 'News and promotional content' },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">{item.label}</p>
                          <p className="text-sm text-gray-500">{item.desc}</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={notifications[item.key]}
                            onChange={(e) => setNotifications({ ...notifications, [item.key]: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button
                  onClick={handleNotificationsSave}
                  disabled={saveNotificationsMutation.isPending}
                  className="btn-primary"
                >
                  {saveNotificationsMutation.isPending ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Preferences
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Profile
