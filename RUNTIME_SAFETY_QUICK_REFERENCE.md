# Frontend Runtime Safety - Quick Reference Guide

## 🚀 Quick Start

### Import Utilities

```javascript
// Safe operations
import { 
  safeMap, 
  safeArrayIncludes, 
  formatViolationType, 
  formatStatus,
  ensureArray,
  ensureString,
  ensureNumber 
} from '@/utils/safeOperations'

// Data normalization
import { 
  normalizeViolation, 
  normalizeDispute, 
  normalizeViolations 
} from '@/utils/normalize'

// Error boundary
import ErrorBoundary from '@/components/ErrorBoundary'
```

---

## 📖 Common Patterns

### ✅ DO: Render Array from API

```javascript
// In useQuery
const { data } = useQuery({
  queryKey: ['violations'],
  queryFn: async () => {
    const response = await api.getViolations()
    return safeMap(response?.data?.data, normalizeViolation, [])
  }
})

// In component
{safeMap(data, (v) => (
  <div key={v?.id || Math.random()}>
    <h3>{formatViolationType(v?.violationType)}</h3>
    <p>₹{ensureNumber(v?.fineAmount, 0).toLocaleString()}</p>
  </div>
))}
```

### ❌ DON'T: Use Raw Array Methods

```javascript
// ❌ BAD
{data.map(v => <div key={v.id}>{v.violationType}</div>)}

// ✅ GOOD
{safeMap(data, v => <div key={v?.id}>{formatViolationType(v?.violationType)}</div>)}
```

---

### ✅ DO: Format Violation Types

```javascript
// ✅ GOOD
<h3>{formatViolationType(violation?.violationType)}</h3>
// Output: "Speed Violation" or "Unknown"

// ❌ BAD
<h3>{violation.violationType?.replace(/_/g, ' ')}</h3>
// Crashes if violationType is null
```

---

### ✅ DO: Check Status

```javascript
// ✅ GOOD
if (safeArrayIncludes(['pending', 'approved'], violation?.status)) {
  // Safe, returns false if status is null/undefined
}

// ❌ BAD
if (['pending', 'approved'].includes(violation.status)) {
  // Works but less safe
}
```

---

### ✅ DO: Access Nested Properties

```javascript
// ✅ GOOD
<p>{violation?.vehicle?.owner?.name || 'N/A'}</p>

// ✅ ALSO GOOD
<p>{safeGet(violation, 'vehicle.owner.name', 'N/A')}</p>

// ❌ BAD
<p>{violation.vehicle.owner.name}</p>
// Crashes if any level is null
```

---

### ✅ DO: Normalize API Responses

```javascript
// ✅ GOOD
queryFn: async () => {
  const response = await api.getData()
  return normalizeViolation(response?.data?.data)
}

// ❌ BAD
queryFn: async () => {
  const response = await api.getData()
  return response.data.data  // Assumes shape
}
```

---

### ✅ DO: Wrap Critical Components

```javascript
// ✅ GOOD
export default () => (
  <ErrorBoundary errorMessage="Failed to load page">
    <MyComponent />
  </ErrorBoundary>
)

// ❌ BAD
export default MyComponent
// No error catching, entire app crashes on error
```

---

## 🎯 Function Reference

### safeMap(array, fn, defaultValue)
Safely map over an array
```javascript
safeMap([1, 2, 3], x => x * 2)  // [2, 4, 6]
safeMap(null, x => x * 2, [])   // []
```

### formatViolationType(type)
Format violation type for display
```javascript
formatViolationType('speed_violation')  // "Speed Violation"
formatViolationType(null)               // "Unknown"
```

### formatStatus(status)
Format status for display
```javascript
formatStatus('pending_review')  // "PENDING REVIEW"
formatStatus(null)              // "UNKNOWN"
```

### ensureArray(value, defaultValue)
Guarantee array return
```javascript
ensureArray([1, 2, 3])  // [1, 2, 3]
ensureArray(null, [])   // []
```

### ensureNumber(value, defaultValue)
Guarantee number return
```javascript
ensureNumber(100)      // 100
ensureNumber('100')    // 100
ensureNumber(null, 0)  // 0
```

### normalizeViolation(violation)
Normalize violation data
```javascript
const safe = normalizeViolation(apiData)
// Guaranteed shape with all fields
```

---

## ⚠️ Common Mistakes

### Mistake 1: Forgetting Optional Chaining
```javascript
// ❌ BAD
<p>{user.profile.name}</p>

// ✅ GOOD
<p>{user?.profile?.name || 'N/A'}</p>
```

### Mistake 2: Using Raw .map()
```javascript
// ❌ BAD
items.map(item => <Card item={item} />)

// ✅ GOOD
safeMap(items, item => <Card item={item} />)
```

### Mistake 3: Not Normalizing API Data
```javascript
// ❌ BAD
return response.data.data

// ✅ GOOD
return normalizeViolation(response?.data?.data)
```

### Mistake 4: Assuming Number Operations
```javascript
// ❌ BAD
<p>₹{violation.fineAmount.toLocaleString()}</p>

// ✅ GOOD
<p>₹{ensureNumber(violation?.fineAmount, 0).toLocaleString()}</p>
```

---

## 🛡️ ErrorBoundary Usage

### Basic Usage
```javascript
<ErrorBoundary>
  <MyComponent />
</ErrorBoundary>
```

### Custom Error Message
```javascript
<ErrorBoundary errorMessage="Failed to load disputes">
  <DisputeReview />
</ErrorBoundary>
```

### With Reset Handler
```javascript
<ErrorBoundary onReset={() => navigate('/dashboard')}>
  <MyComponent />
</ErrorBoundary>
```

---

## 📝 Checklist for New Components

- [ ] Import safe operation utilities
- [ ] Normalize all API responses in useQuery
- [ ] Use `safeMap()` for all `.map()` calls
- [ ] Use `formatViolationType()` for violation types
- [ ] Use `formatStatus()` for status display
- [ ] Use optional chaining `?.` for nested access
- [ ] Wrap with ErrorBoundary if component is critical
- [ ] Use `ensureArray()` before iteration
- [ ] Use `ensureNumber()` before numeric operations
- [ ] Test with null/undefined data

---

## 🔍 Testing Your Code

### Test with Null Data
```javascript
// Pass null to your component
<MyComponent data={null} />

// Should not crash, should show fallback
```

### Test with Empty Arrays
```javascript
// Pass empty array
<MyComponent items={[]} />

// Should show "No items" message
```

### Test with Malformed Data
```javascript
// Pass incomplete object
<MyComponent violation={{ id: '123' }} />

// Should handle missing fields gracefully
```

---

## 🎓 Best Practices

1. **Always normalize API data** - Use `normalizeViolation()` etc.
2. **Never trust backend shape** - Use optional chaining and type guards
3. **Use safe utilities** - Don't use raw `.map()`, `.includes()`, `.replace()`
4. **Wrap critical components** - Use ErrorBoundary for components with complex logic
5. **Provide fallback values** - Use `|| 'N/A'` or default values
6. **Log errors in development** - Utilities do this automatically
7. **Test with bad data** - Null, undefined, empty arrays, malformed objects

---

## 🚨 When Things Go Wrong

### If you see: "Cannot read property X of undefined"
- Add optional chaining: `obj?.prop` instead of `obj.prop`
- Use `safeGet()`: `safeGet(obj, 'prop.nested', 'default')`

### If you see: "X.map is not a function"
- Use `safeMap()`: `safeMap(arr, fn, [])`
- Or `ensureArray()`: `ensureArray(arr).map(fn)`

### If you see: "Cannot read property 'replace' of null"
- Use `formatViolationType()` or `formatStatus()`
- Or check type: `typeof str === 'string'`

### If entire component crashes
- Wrap with `<ErrorBoundary>`
- Check all API response normalizations
- Verify all array operations use safe utilities

---

## 📚 Additional Resources

- Full documentation: `FRONTEND_RUNTIME_SAFETY_COMPLETE.md`
- Utility source: `frontend/src/utils/safeOperations.js`
- Normalization source: `frontend/src/utils/normalize.js`
- ErrorBoundary source: `frontend/src/components/ErrorBoundary.jsx`

---

**Remember:** When in doubt, use the safe utility! It's better to be defensive than to crash.
