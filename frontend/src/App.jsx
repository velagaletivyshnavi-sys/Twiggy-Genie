
import { useState } from 'react'
import './App.css'

const API = 'http://localhost:5000/api'

const foodPhotos = {
  biryani: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=700',
  pizza: 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=700',
  dosa: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=700',
  food: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=700',
}

function foodImage(value = '') {
  const v = String(value).toLowerCase()

  if (v.includes('biryani') || v.includes('mughlai')) return foodPhotos.biryani
  if (v.includes('pizza') || v.includes('italian')) return foodPhotos.pizza
  if (v.includes('dosa') || v.includes('south')) return foodPhotos.dosa

  return foodPhotos.food
}

function App() {
  const [token, setToken] = useState('')
  const [city, setCity] = useState('Bengaluru')
  const [cuisine, setCuisine] = useState('')
  const [budget, setBudget] = useState('500')

  const [restaurants, setRestaurants] = useState([])
  const [selectedRestaurant, setSelectedRestaurant] = useState(null)
  const [menu, setMenu] = useState([])
  const [cart, setCart] = useState(null)

  const [message, setMessage] = useState(
    'What would you like to eat today?'
  )
  const [request, setRequest] = useState('')
  const [loading, setLoading] = useState(false)

  const headers = (t = token) => ({
    Authorization: `Bearer ${t}`,
    'Content-Type': 'application/json',
  })

  async function startGenie() {
    setLoading(true)
    setMessage('Connecting to your food genie...')

    try {
      const res = await fetch(`${API}/eval/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diet: 'veg',
          allergens: [],
          city,
          budget: Number(budget),
        }),
      })

      const data = await res.json()

      if (!res.ok || !data.token) {
        throw new Error(data.message || 'Connection failed')
      }

      setToken(data.token)
      setMessage('Your Genie is ready! Let us find delicious food.')

      await searchRestaurants(data.token)
    } catch (err) {
      setMessage(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function searchRestaurants(t = token) {
    if (!t) {
      return startGenie()
    }

    setLoading(true)

    try {
      const params = new URLSearchParams({
        city,
        veg: 'true',
        maxPrice: budget,
      })

      if (cuisine.trim()) {
        params.set('cuisine', cuisine.trim())
      }

      const res = await fetch(
        `${API}/restaurants/search?${params.toString()}`,
        { headers: headers(t) }
      )

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || 'Restaurant search failed')
      }

      const list = Array.isArray(data)
        ? data
        : data.restaurants || data.data || []

      setRestaurants(list)
      setSelectedRestaurant(null)
      setMenu([])

      setMessage(
        list.length
          ? `I found ${list.length} restaurants for you!`
          : 'No restaurants found. Try another search.'
      )
    } catch (err) {
      setMessage(err.message)
      setRestaurants([])
    } finally {
      setLoading(false)
    }
  }

  async function openMenu(restaurant) {
    setSelectedRestaurant(restaurant)
    setMenu([])
    setLoading(true)

    try {
      const id =
        restaurant.id ||
        restaurant.restaurantId ||
        restaurant.restaurant_id

      if (!id) {
        throw new Error('Restaurant ID is missing.')
      }

      const res = await fetch(`${API}/menus/${id}`, {
        headers: headers(),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || 'Menu could not load')
      }

      setMenu(
        Array.isArray(data)
          ? data
          : data.dishes || data.menu || data.data || []
      )

      setMessage(`Here is the menu for ${restaurant.name || 'this restaurant'}!`)
    } catch (err) {
      setMessage(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function addToCart(dish) {
    try {
      const res = await fetch(`${API}/cart/add`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          dishId: dish.id || dish.dishId || dish.dish_id,
          quantity: 1,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || 'Could not add item')
      }

      setMessage(`${dish.name || dish.dish_name} added to your cart!`)
      await viewCart()
    } catch (err) {
      setMessage(err.message)
    }
  }

  async function viewCart() {
    if (!token) {
      setMessage('Connect to your Genie first!')
      return
    }

    try {
      const res = await fetch(`${API}/cart/`, {
        headers: headers(),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || 'Could not load cart')
      }

      setCart(data.cart || data)
    } catch (err) {
      setMessage(err.message)
    }
  }

  function sendMessage(text = request) {
    const value = text.trim()

    if (!value) return

    setMessage(`You asked: "${value}". Let me find something delicious!`)
    setRequest('')
  }

  const cartItems = cart?.items || cart?.cartItems || []

  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 1),
    0
  )

  return (
    <div className="app" id="home">

      {/* NAVIGATION */}

      <nav className="navbar">
        <a className="brand" href="#home">
          <img
            src="/images/boy-genie.png"
            alt="Twiggy Genie mascot"
            className="brand-logo"
          />

          <span>
            Twiggy <b>Genie</b>
            <small>Good Food. Smart Choices.</small>
          </span>
        </a>

        <div className="nav-links">
          <a className="active" href="#home">⌂ Home</a>
          <a href="#restaurants">▤ Menu</a>
          <a href="#cart">🛒 Cart</a>
          <a href="#orders">♧ Orders</a>
        </div>

        <div className="profile">
          <span className="profile-icon">●</span>
          <span>Food lover</span>
        </div>
      </nav>

      {/* HERO SECTION */}

      <header className="hero">

        <div className="hero-copy">
          <span className="hero-tag">
            ✦ YOUR PERSONAL FOOD GENIE ✦
          </span>

          <h1>
            Cravings? We've got
            <br />
            the <em>magic.</em>
          </h1>

          <p>
            Discover delicious food, find restaurants
            <br />
            and order with your AI food assistant.
          </p>
        </div>

        {/* ACTUAL BOY CHARACTER */}

        <div className="hero-mascot">
          <img
            src="/images/boy-genie.png"
            alt="Twiggy Genie, your friendly food assistant"
            className="boy-genie"
          />

          <div className="speech">
            Hi! I'm Twiggy Genie!
            <br />
            What would you like
            <br />
            to eat today? 😊
          </div>
        </div>

        {/* RESTAURANT SEARCH BAR */}

        <div className="hero-search">

          <label>
            <span>📍</span>
            <input
              value={city}
              onChange={e => setCity(e.target.value)}
              placeholder="Your city"
              aria-label="Your city"
            />
          </label>

          <label>
            <span>🍴</span>
            <input
              value={cuisine}
              onChange={e => setCuisine(e.target.value)}
              placeholder="Any Cuisine"
              aria-label="Cuisine"
            />
          </label>

          <label>
            <span className="rupee">₹</span>
            <input
              type="number"
              value={budget}
              onChange={e => setBudget(e.target.value)}
              placeholder="Budget"
              aria-label="Budget"
              min="1"
            />
          </label>

          <button
            onClick={() => token ? searchRestaurants() : startGenie()}
            disabled={loading}
          >
            ✨ {loading ? 'Please wait...' : 'Find Restaurants →'}
          </button>
        </div>

      </header>

      {/* MAIN THREE-COLUMN DASHBOARD */}

      <main className="dashboard">

        {/* LEFT: GENIE CHAT */}

        <section className="chat-panel">

          <div className="chat-heading">
            <b>✦ Your Genie</b>
            <span>● Online</span>
          </div>

          <div className="chat-welcome">

            <img
              src="/images/boy-genie.png"
              alt="Twiggy Genie"
              className="chat-avatar"
            />

            <div className="chat-bubble">
              <b>Hello! I'm Twiggy Genie! 👋</b>
              <p>{message}</p>
            </div>

          </div>

          <div className="suggestions">
            <button onClick={() => sendMessage('Find biryani')}>
              Find biryani 🍛
            </button>

            <button onClick={() => sendMessage('Something spicy')}>
              Something spicy 🌶️
            </button>

            <button onClick={() => sendMessage('Healthy food')}>
              Healthy food 🥗
            </button>
          </div>

          <div className="chat-entry">
            <input
              value={request}
              onChange={e => setRequest(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Tell me your preference..."
            />

            <button onClick={() => sendMessage()} aria-label="Send message">
              ➤
            </button>
          </div>

          <p className="chat-footnote">
            Your preferences and food safety come first. 💜
          </p>

        </section>

        {/* CENTRE: RESTAURANTS AND MENUS */}

        <section className="restaurant-panel" id="restaurants">

          <div className="section-heading">
            <h2>🍴 Popular Restaurants</h2>

            <button onClick={() => searchRestaurants()}>
              View All →
            </button>
          </div>

          {loading && (
            <div className="loading-message">
              Finding delicious food for you...
            </div>
          )}

          <div className="restaurant-grid">

            {restaurants.slice(0, 6).map((restaurant, index) => {
              const name =
                restaurant.name ||
                restaurant.restaurantName ||
                'Restaurant'

              const cuisineName =
                restaurant.cuisine || 'Delicious food'

              return (
                <article
                  className="restaurant-card"
                  key={restaurant.id || restaurant.restaurantId || index}
                >

                  <div className="food-photo">
                    <img
                      src={foodImage(`${name} ${cuisineName}`)}
                      alt={name}
                      onError={e => {
                        e.currentTarget.src = foodPhotos.food
                      }}
                    />

                    <span>
                      ⭐ {restaurant.rating ?? '—'}
                    </span>
                  </div>

                  <div className="restaurant-details">
                    <h3>{name}</h3>

                    <p>{cuisineName}</p>

                    <p className="delivery">
                      ◷ Delivery details shown at checkout
                    </p>

                    <button onClick={() => openMenu(restaurant)}>
                      View Menu →
                    </button>
                  </div>

                </article>
              )
            })}

          </div>

          {!restaurants.length && !loading && (
            <div className="empty-restaurants">
              <span>🍽️</span>
              <b>Your next favourite meal is waiting!</b>
              <p>Find restaurants to discover delicious food.</p>
            </div>
          )}

          {/* RESTAURANT MENU */}

          {selectedRestaurant && (
            <div className="menu-section">

              <div className="section-heading">
                <h2>
                  {selectedRestaurant.name ||
                    selectedRestaurant.restaurantName ||
                    'Restaurant'} Menu
                </h2>

                <button onClick={() => setSelectedRestaurant(null)}>
                  Close ✕
                </button>
              </div>

              {menu.length > 0 ? (
                <div className="menu-grid">

                  {menu.map((dish, index) => (
                    <article
                      className="dish-card"
                      key={dish.id || dish.dishId || index}
                    >

                      <img
                        src={foodImage(dish.category || dish.name)}
                        alt={dish.name || dish.dish_name}
                        onError={e => {
                          e.currentTarget.src = foodPhotos.food
                        }}
                      />

                      <div>
                        <h3>{dish.name || dish.dish_name}</h3>
                        <b>₹{dish.price}</b>

                        <button onClick={() => addToCart(dish)}>
                          Add to Cart +
                        </button>
                      </div>

                    </article>
                  ))}

                </div>
              ) : (
                <p className="loading-message">
                  {loading ? 'Loading menu...' : 'No menu items available.'}
                </p>
              )}

            </div>
          )}

        </section>

        {/* RIGHT: CART */}

        <aside className="cart-panel" id="cart">

          <div className="cart-heading">
            <b>🛒 Your Cart</b>
            <span>{cartCount}</span>
          </div>

          {cartItems.length ? (

            <div className="cart-items">

              {cartItems.map((item, index) => (
                <div className="cart-item" key={item.id || index}>

                  <img
                    src={foodImage(item.name || item.dish_name)}
                    alt=""
                  />

                  <div>
                    <b>{item.name || item.dish_name}</b>
                    <p>₹{item.price} × {item.quantity}</p>
                  </div>

                </div>
              ))}

            </div>

          ) : (

            <div className="cart-empty">
              <span>🛒</span>
              <b>Your cart is empty</b>
              <p>Add some delicious food!</p>
            </div>

          )}

          <button className="browse-button" onClick={viewCart}>
            Browse Menu →
          </button>

          <p className="secure-note">
            🛡 Secure & Safe Ordering
          </p>

        </aside>

      </main>

      {/* FOOTER */}

      <footer className="footer">

        <div>
          ⚡ <b>Fast Delivery</b>
          <small>Hot & Fresh</small>
        </div>

        <div>
          🛡 <b>Secure Payments</b>
          <small>Your Safety First</small>
        </div>

        <div>
          ♡ <b>Personalized Picks</b>
          <small>Just for You</small>
        </div>

        <div className="footer-message">
          Let's make food magical together! 💕
          <small>— Twiggy Genie</small>
        </div>

      </footer>

    </div>
  )
}

export default App
