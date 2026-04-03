"""
Circuit Breaker for Backend API Calls
Prevents cascading failures when backend is unreachable
"""

import time
from enum import Enum
from dataclasses import dataclass, field
from typing import Callable, Any
from app.core.logging import logger


class CircuitState(Enum):
    """Circuit breaker states"""
    CLOSED = "closed"  # Normal operation
    OPEN = "open"      # Blocking requests due to failures
    HALF_OPEN = "half_open"  # Testing if backend recovered


@dataclass
class CircuitBreakerConfig:
    """Circuit breaker configuration"""
    failure_threshold: int = 5  # Open after 5 failures
    success_threshold: int = 2  # Close after 2 successes in half-open
    timeout: int = 60  # Stay open for 60 seconds before trying half-open
    

@dataclass
class CircuitBreaker:
    """
    Circuit breaker implementation for backend API calls
    
    Usage:
        breaker = CircuitBreaker(name="backend-evidence-upload")
        result = breaker.call(lambda: upload_evidence())
    """
    name: str
    config: CircuitBreakerConfig = field(default_factory=CircuitBreakerConfig)
    state: CircuitState = CircuitState.CLOSED
    failure_count: int = 0
    success_count: int = 0
    last_failure_time: float = 0
    
    def call(self, func: Callable, *args, **kwargs) -> Any:
        """
        Execute function with circuit breaker protection
        
        Args:
            func: Function to execute
            *args, **kwargs: Function arguments
            
        Returns:
            Function result
            
        Raises:
            CircuitBreakerOpenError: If circuit is open
            Original exception: If function fails
        """
        # Check if circuit is open
        if self.state == CircuitState.OPEN:
            if time.time() - self.last_failure_time >= self.config.timeout:
                logger.info(f"[Circuit Breaker] {self.name}: Entering HALF_OPEN state")
                self.state = CircuitState.HALF_OPEN
                self.success_count = 0
            else:
                raise CircuitBreakerOpenError(
                    f"Circuit breaker '{self.name}' is OPEN. Backend may be unreachable."
                )
        
        try:
            # Execute function
            result = func(*args, **kwargs)
            
            # Record success
            self._on_success()
            
            return result
            
        except Exception as e:
            # Record failure
            self._on_failure()
            raise
    
    def _on_success(self):
        """Handle successful call"""
        if self.state == CircuitState.HALF_OPEN:
            self.success_count += 1
            logger.info(f"[Circuit Breaker] {self.name}: Success in HALF_OPEN ({self.success_count}/{self.config.success_threshold})")
            
            if self.success_count >= self.config.success_threshold:
                logger.info(f"[Circuit Breaker] {self.name}: Closing circuit (backend recovered)")
                self.state = CircuitState.CLOSED
                self.failure_count = 0
                self.success_count = 0
        else:
            # Reset failure count on success in CLOSED state
            self.failure_count = 0
    
    def _on_failure(self):
        """Handle failed call"""
        self.failure_count += 1
        self.last_failure_time = time.time()
        
        logger.warning(f"[Circuit Breaker] {self.name}: Failure count: {self.failure_count}/{self.config.failure_threshold}")
        
        if self.failure_count >= self.config.failure_threshold:
            logger.error(f"[Circuit Breaker] {self.name}: Opening circuit (backend unreachable)")
            self.state = CircuitState.OPEN
            self.success_count = 0
        
        if self.state == CircuitState.HALF_OPEN:
            logger.warning(f"[Circuit Breaker] {self.name}: Failed in HALF_OPEN, reopening circuit")
            self.state = CircuitState.OPEN
            self.success_count = 0
    
    def reset(self):
        """Manually reset circuit breaker"""
        logger.info(f"[Circuit Breaker] {self.name}: Manual reset")
        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self.success_count = 0
        self.last_failure_time = 0
    
    def get_status(self) -> dict:
        """Get circuit breaker status"""
        return {
            "name": self.name,
            "state": self.state.value,
            "failure_count": self.failure_count,
            "success_count": self.success_count,
            "last_failure_time": self.last_failure_time
        }


class CircuitBreakerOpenError(Exception):
    """Raised when circuit breaker is open"""
    pass


# Global circuit breaker instances
_circuit_breakers = {}


def get_circuit_breaker(name: str, config: CircuitBreakerConfig = None) -> CircuitBreaker:
    """
    Get or create circuit breaker by name
    
    Args:
        name: Circuit breaker identifier
        config: Optional custom configuration
        
    Returns:
        CircuitBreaker instance
    """
    if name not in _circuit_breakers:
        _circuit_breakers[name] = CircuitBreaker(
            name=name,
            config=config or CircuitBreakerConfig()
        )
    return _circuit_breakers[name]


def get_all_circuit_breakers() -> dict:
    """Get status of all circuit breakers"""
    return {name: breaker.get_status() for name, breaker in _circuit_breakers.items()}
