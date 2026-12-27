
import { useState } from 'react'
import './App.css'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const foodPhotos = {
  biryani: [
    'https://images.unsplash.com/photo-1563379091339-03246963d96c?w=700',
    'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=700',
    'https://images.unsplash.com/photo-1565084888279-aca607ecce0c?w=700',
  ],
  pizza: [
    'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=700',
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=700',
  ],
  dosa: [
    'https://images.unsplash.com/photo-1630383249896-424e482df921?w=700',
    'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=700',
  ],
  idli: [
    'https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=700',
  ],
  paratha: [
    'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=700',
    'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=700',
  ],
  chole: [
    'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=700',
    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=700',
  ],
  rice: [
    'https://images.unsplash.com/photo-1596560548464-f010549b84d7?w=700',
  ],
  friedRice: [
    'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=700',
    'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700',
  ],
  noodles: [
    'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=700',
    'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=700',
  ],
  paneer: [
    'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=700',
    'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=700',
  ],
  burger: [
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700',
    'https://images.unsplash.com/photo-1550547660-d9450f859349?w=700',
  ],
  salad: [
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=700',
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=700',
  ],
  pasta: [
    'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=700',
    'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=700',
  ],
  soup: [
    'https://images.unsplash.com/photo-1547592180-85f173990554?w=700',
    'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=700',
  ],
  sandwich: [
    'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=700',
    'https://images.unsplash.com/photo-1553909489-cd47e0ef937f?w=700',
  ],
  thali: [
    'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=700',
  ],
  chicken: [
    'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=700',
    'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=700',
  ],
  samosa: [
    'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?w=700',
  ],
  dessert: [
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=700',
  ],
  food: [
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=700',
    'https://images.unsplash.com/photo-1563379091339-03246963d96c?w=700',
  ],
}

function foodImage(value = '', id = '', index = 0) {
  const v = String(value).toLowerCase()
  let category = 'food'

  if (v.includes('chole') || v.includes('bhature')) category = 'chole'
  else if (v.includes('fried rice') || v.includes('schezwan rice')) category = 'friedRice'
  else if (v.includes('biryani')) category = 'biryani'
  else if (v.includes('paratha')) category = 'paratha'
  else if (v.includes('paneer')) category = 'paneer'
  else if (v.includes('dosa')) category = 'dosa'
  else if (v.includes('idli')) category = 'idli'
  else if (v.includes('pizza')) category = 'pizza'
  else if (v.includes('noodle') || v.includes('chow mein')) category = 'noodles'
  else if (v.includes('burger')) category = 'burger'
  else if (v.includes('sandwich')) category = 'sandwich'
  else if (v.includes('pasta') || v.includes('macaroni')) category = 'pasta'
  else if (v.includes('salad')) category = 'salad'
  else if (v.includes('soup')) category = 'soup'
  else if (v.includes('thali')) category = 'thali'
  else if (v.includes('samosa')) category = 'samosa'
  else if (v.includes('cake') || v.includes('dessert') || v.includes('ice cream')) category = 'dessert'
  else if (v.includes('chicken') || v.includes('mutton') || v.includes('fish')) category = 'chicken'
  else if (v.includes('rice')) category = 'rice'

  const photos = foodPhotos[category] || foodPhotos.food
  const photoIndex = Math.abs(Number(index) || 0) % photos.length

  return photos[photoIndex]
}

function parseRequest(value, defaultBudget) {
  const text = value.toLowerCase()

  const priceMatch = text.match(
    /(?:under|below|less than|max(?:imum)?|budget|within|₹|rs\.?)\s*₹?\s*(\d+)/i
  )

  const timeMatch = text.match(
    /(\d+)\s*(?:minutes|minute|mins|min)\b/i
  )

  const allergyWords = [
    'peanuts', 'peanut', 'groundnut',
    'milk', 'dairy', 'almond', 'cashew',
    'walnut', 'gluten', 'wheat',
    'soy', 'soya', 'egg', 'fish',
    'shellfish', 'sesame'
  ]

  const detectedAllergies = allergyWords.filter(word =>
    text.includes(word)
  )

  let diet = 'veg'

  if (/\bjain\b/.test(text)) {
    diet = 'jain'
  } else if (
    /\bnon[\s-]?veg\b|\bchicken\b|\bmutton\b|\bfish\b|\bmeat\b/.test(text)
  ) {
    diet = 'nonveg'
  } else if (/\beggetarian\b/.test(text)) {
    diet = 'eggetarian'
  }

  const foodKeywords = [
    'biryani', 'pizza', 'dosa', 'paneer',
    'burger', 'sandwich', 'rice', 'noodles',
    'pasta', 'idli', 'paratha', 'salad',
    'soup', 'thali', 'chicken', 'mutton',
    'fish', 'tikka', 'roll', 'roti'
  ]

  const requestedFoods = foodKeywords.filter(word =>
    text.includes(word)
  )

  return {
    diet,
    allergies: [...new Set(detectedAllergies)],
    budget: priceMatch
      ? Number(priceMatch[1])
      : Number(defaultBudget),
    requestedTime: timeMatch ? Number(timeMatch[1]) : null,
    maxPrepTime: /\b(prep|preparation|cook|cooking)\b/.test(text)
      ? (timeMatch ? Number(timeMatch[1]) : null)
      : null,
    wantsSpicy: /spicy|hot|chilli|chili|extra spice|masala/.test(text),
    wantsHealthy: /healthy|light food|low calorie|salad/.test(text),
    requestedFoods,
  }
}

function parseAllergens(value) {
  if (Array.isArray(value)) return value

  try {
    return JSON.parse(value || '[]')
  } catch {
    return String(value || '')
      .split(',')
      .map(item => item.trim())
      .filter(Boolean)
  }
}

function normalizeAllergen(value) {
  const item = String(value).toLowerCase().trim()

  if (item.includes('groundnut')) return 'peanut'
  if (item.includes('peanut')) return 'peanut'
  if (item.includes('milk') || item.includes('dairy')) return 'milk'
  if (item.includes('soya')) return 'soy'

  return item
}

function dishMatches(dish, preferences) {
  const vegType = String(dish.veg_type || '').toLowerCase()

  if (preferences.diet === 'veg' && vegType !== 'veg') return false
  if (preferences.diet === 'nonveg' && vegType === 'veg') return false

  if (
    preferences.diet === 'jain' &&
    (!Number(dish.jain_friendly) || vegType !== 'veg')
  ) return false

  if (
    preferences.diet === 'eggetarian' &&
    !['veg', 'egg', 'eggetarian'].includes(vegType)
  ) return false

  if (Number(dish.price) > preferences.budget) return false

  if (
    preferences.maxPrepTime !== null &&
    Number(dish.prep_minutes) > preferences.maxPrepTime
  ) return false

  if (preferences.wantsSpicy) {
    const spice = String(dish.spice_level || '').toLowerCase()
    const numericSpice = Number(spice)

    const spicy =
      numericSpice >= 3 ||
      ['high', 'hot', 'spicy', 'very spicy'].includes(spice)

    if (!spicy) return false
  }

  const dishAllergens = parseAllergens(dish.allergens)
    .map(normalizeAllergen)

  const hasAllergen = preferences.allergies.some(allergy => {
    const requested = normalizeAllergen(allergy)

    return dishAllergens.some(item =>
      item.includes(requested) || requested.includes(item)
    )
  })

  if (hasAllergen) return false

  const name = String(dish.name || '').toLowerCase()

  if (
    preferences.requestedFoods.length &&
    !preferences.requestedFoods.some(word => name.includes(word))
  ) return false

  if (
    preferences.wantsHealthy &&
    !/salad|soup|steamed|healthy|light|vegetable/.test(name)
  ) return false

  return true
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

  const [preferences, setPreferences] = useState(null)
  const [orderPreview, setOrderPreview] = useState(null)
  const [confirmationId, setConfirmationId] = useState('')
  const [orderResult, setOrderResult] = useState(null)

  const headers = (activeToken = token) => ({
    Authorization: `Bearer ${activeToken}`,
    'Content-Type': 'application/json',
  })

  async function readResponse(res) {
    let data

    try {
      data = await res.json()
    } catch {
      throw new Error('The server returned an invalid response.')
    }

    if (!res.ok) {
      throw new Error(data.message || 'Something went wrong')
    }

    return data
  }

  async function connectGenie(prefs) {
    const res = await fetch(`${API}/eval/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        diet: prefs.diet,
        allergens: prefs.allergies,
        city,
        budget: prefs.budget,
      }),
    })

    const data = await readResponse(res)

    if (!data.token) {
      throw new Error('Could not connect to Twiggy Genie.')
    }

    setToken(data.token)
    return data.token
  }

  async function findMatchingFood(value) {
    if (!value.trim() || loading) return

    setRequest('')
    setLoading(true)
    setOrderPreview(null)
    setConfirmationId('')
    setOrderResult(null)

    try {
      const prefs = parseRequest(value, budget)

      setPreferences(prefs)
      setMessage('✨ Understanding your food preferences...')

      const activeToken = await connectGenie(prefs)

      setMessage('🤖 Twiggy Genie AI is thinking...')

      let genieReply = ''

      try {
        const agentRes = await fetch(`${API}/agent/chat`, {
          method: 'POST',
          headers: headers(activeToken),
          body: JSON.stringify({ message: value }),
        })

        const agentData = await readResponse(agentRes)
        genieReply = agentData.reply || ''

        console.log('Gemini Agent Reply:', genieReply)
        console.log('MCP Tool Calls:', agentData.toolCalls || [])

        // REFRESH FRONTEND CART AFTER MCP ADD-TO-CART
        const addedThroughMCP = (agentData.toolCalls || []).some(tool => {
          if (tool.name !== 'add_to_cart') return false

          const result = tool.result

          return result && result.isError !== true
        })

        if (addedThroughMCP) {
          await viewCart(activeToken)
        }

      } catch (agentError) {
        console.error('Gemini Agent Error:', agentError)
        throw new Error(`AI agent connection failed: ${agentError.message}`)
      }

      setMessage('🔍 Checking matching restaurants and dishes...')

      const params = new URLSearchParams({
        city,
        maxPrice: String(prefs.budget),
      })

      if (prefs.diet === 'veg' || prefs.diet === 'jain') {
        params.set('veg', 'true')
      }

      if (cuisine.trim()) {
        params.set('cuisine', cuisine.trim())
      }

      const restaurantRes = await fetch(
        `${API}/restaurants/search?${params.toString()}`,
        { headers: headers(activeToken) }
      )

      const restaurantData = await readResponse(restaurantRes)

      const restaurantList =
        restaurantData.restaurants ||
        restaurantData.data ||
        []

      const results = await Promise.all(
        restaurantList.map(async restaurant => {
          if (
            restaurant.is_open === false ||
            Number(restaurant.is_open) === 0
          ) return null

          const menuRes = await fetch(
            `${API}/menus/${restaurant.id}`,
            { headers: headers(activeToken) }
          )

          if (!menuRes.ok) return null

          const menuData = await menuRes.json()
          const dishes = menuData.dishes || []

          const matchingDishes = dishes.filter(dish =>
            dishMatches(dish, prefs)
          )

          if (!matchingDishes.length) return null

          return { ...restaurant, matchingDishes }
        })
      )

      const matches = results.filter(Boolean)
      setRestaurants(matches)

      if (!matches.length) {
        setSelectedRestaurant(null)
        setMenu([])
        setMessage(
          `${genieReply}\n\n😕 No dishes matched all your requirements.`
        )
        return
      }

      const firstRestaurant = matches[0]

      const totalDishes = matches.reduce(
        (total, restaurant) =>
          total + restaurant.matchingDishes.length,
        0
      )

      setSelectedRestaurant(firstRestaurant)
      setMenu(firstRestaurant.matchingDishes)

      let resultMessage =
        `${genieReply}\n\n✨ Found ${totalDishes} matching dishes in ${matches.length} restaurants! Choose your favourite.`

      if (prefs.requestedTime !== null && prefs.maxPrepTime === null) {
        resultMessage +=
          '\n\nNote: delivery time cannot currently be verified; the dataset does not provide a reliable delivery ETA.'
      }

      setMessage(resultMessage)
    } catch (err) {
      setMessage(`Oops! ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  async function sendMessage(text = request) {
    await findMatchingFood(text)
  }

  async function searchRestaurants() {
    const searchText = cuisine.trim()
      ? `${cuisine} food under ₹${budget}`
      : `vegetarian food under ₹${budget}`

    await findMatchingFood(searchText)
  }

  async function openMenu(restaurant) {
    setSelectedRestaurant(restaurant)
    setMenu([])
    setLoading(true)

    try {
      if (restaurant.matchingDishes) {
        setMenu(restaurant.matchingDishes)
        setMessage(`Here are your matching dishes from ${restaurant.name}!`)
        return
      }

      const res = await fetch(
        `${API}/menus/${restaurant.id}`,
        { headers: headers() }
      )

      const data = await readResponse(res)

      setMenu(data.dishes || data.menu || [])
      setMessage(`Here is the menu for ${restaurant.name}!`)
    } catch (err) {
      setMessage(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function addToCart(dish) {
    if (!token) {
      setMessage('Please search for food first to connect your Genie.')
      return
    }

    setLoading(true)

    try {
      const res = await fetch(`${API}/cart/add`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          dishId: dish.id,
          quantity: 1,
        }),
      })

      await readResponse(res)

      setMessage(`${dish.name} added to your cart!`)
      await viewCart(token)
    } catch (err) {
      setMessage(err.message)
    } finally {
      setLoading(false)
    }
  }

  // UPDATED: ACCEPTS THE CURRENT ACTIVE TOKEN
  async function viewCart(activeToken = token) {
    if (!activeToken) {
      setMessage('Connect to your Genie first!')
      return
    }

    try {
      const res = await fetch(`${API}/cart/`, {
        headers: headers(activeToken),
      })

      const data = await readResponse(res)

      setCart(data.cart || data)
    } catch (err) {
      setMessage(err.message)
    }
  }

  async function previewOrder() {
    if (!token) {
      setMessage('Connect to your Genie first!')
      return
    }

    setLoading(true)

    try {
      const res = await fetch(`${API}/orders/preview`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({}),
      })

      const data = await readResponse(res)

      const id =
        data.confirmationId ||
        data.confirmation_id ||
        data.confirmation?.confirmationId ||
        data.confirmation?.confirmation_id

      if (!id) {
        throw new Error('The order preview did not return a confirmation ID.')
      }

      setConfirmationId(id)
      setOrderPreview(data)
      setMessage(
        'Your order is ready for review. Check everything before confirming!'
      )
    } catch (err) {
      setMessage(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function placeOrder() {
    if (!confirmationId) {
      setMessage('Please preview your order first.')
      return
    }

    setLoading(true)

    try {
      const total = Number(
        orderPreview?.total ||
        orderPreview?.order?.total ||
        cart?.total ||
        0
      )

      if (total > 2000) {
        const approved = window.confirm(
          `Your order total is ₹${total}. Do you want to confirm this high-value order?`
        )

        if (!approved) {
          setMessage('Order not placed. You can review your cart again.')
          return
        }
      }

      const res = await fetch(`${API}/orders/place`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          confirmationId,
          confirmHighValue: total > 2000,
        }),
      })

      const data = await readResponse(res)

      setOrderResult(data)
      setOrderPreview(null)
      setConfirmationId('')

      setMessage(
        `🎉 Order placed successfully! Order ID: ${data.orderId || data.order?.id || 'Confirmed'}`
      )

      await viewCart()
    } catch (err) {
      setMessage(err.message)
    } finally {
      setLoading(false)
    }
  }

  const cartItems =
    cart?.items ||
    cart?.cartItems ||
    cart?.cart?.items ||
    []

  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 1),
    0
  )

  const cartTotal = Number(
    cart?.total ??
    cart?.total_amount ??
    cart?.cart?.total ??
    cartItems.reduce(
      (total, item) =>
        total +
        Number(item.price || item.unit_price || 0) *
        Number(item.quantity || 1),
      0
    )
  )

  return (
    <div className="app" id="home">
      <nav className="navbar">
        <a className="brand" href="#home">
          <img
            src="/images/mini-chef.png"
            alt="Twiggy Genie Lady Chef"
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

          <button onClick={searchRestaurants} disabled={loading}>
            ✨ {loading ? 'Please wait...' : 'Find Restaurants →'}
          </button>
        </div>
      </header>

      <main className="dashboard">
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
              <p style={{ whiteSpace: 'pre-line' }}>{message}</p>
            </div>
          </div>

          <div className="suggestions">
            <button
              onClick={() => sendMessage('Find veg biryani under 300')}
              disabled={loading}
            >
              Veg biryani 🍛
            </button>

            <button
              onClick={() => sendMessage('Something spicy')}
              disabled={loading}
            >
              Something spicy 🌶️
            </button>

            <button
              onClick={() => sendMessage('Healthy vegetarian food')}
              disabled={loading}
            >
              Healthy food 🥗
            </button>
          </div>

          <div className="chat-entry">
            <input
              value={request}
              onChange={e => setRequest(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') sendMessage()
              }}
              placeholder="Tell me your preference..."
            />

            <button
              onClick={() => sendMessage()}
              disabled={loading}
              aria-label="Send message"
            >
              ➤
            </button>
          </div>

          <p className="chat-footnote">
            Your preferences and food safety come first. 💜
          </p>
        </section>

        <section className="restaurant-panel" id="restaurants">
          <div className="section-heading">
            <h2>🍴 Matching Restaurants</h2>
            <button onClick={searchRestaurants} disabled={loading}>
              View All →
            </button>
          </div>

          {loading && (
            <div className="loading-message">
              Finding delicious food for you...
            </div>
          )}

          {preferences && (
            <div className="loading-message">
              <b>Your search preferences:</b>
              <p>
                {preferences.diet} · ₹{preferences.budget}
                {preferences.maxPrepTime !== null
                  ? ` · Prep time up to ${preferences.maxPrepTime} min`
                  : ''}
                {preferences.wantsSpicy ? ' · Spicy' : ''}
                {preferences.allergies.length
                  ? ` · Avoid: ${preferences.allergies.join(', ')}`
                  : ''}
              </p>

              {preferences.requestedTime !== null &&
                preferences.maxPrepTime === null && (
                  <p>
                    Delivery time is not verified by the current dataset.
                  </p>
                )}
            </div>
          )}

          <div className="restaurant-grid">
            {restaurants.slice(0, 6).map((restaurant, index) => {
              const name = restaurant.name || 'Restaurant'
              const cuisineName = restaurant.cuisine || 'Delicious food'
              const featuredDish = restaurant.matchingDishes?.[0]

              return (
                <article
                  className="restaurant-card"
                  key={restaurant.id || index}
                >
                  <div className="food-photo">
                    <img
                      src={foodImage(
                        featuredDish?.name || cuisineName,
                        featuredDish?.id || restaurant.id,
                        index
                      )}
                      alt={featuredDish?.name || cuisineName}
                      onError={e => {
                        e.currentTarget.onerror = null
                        e.currentTarget.src = foodPhotos.food[0]
                      }}
                    />

                    <span>⭐ {restaurant.rating ?? '—'}</span>
                  </div>

                  <div className="restaurant-details">
                    <h3>{name}</h3>
                    <p>{cuisineName}</p>

                    <p className="delivery">
                      {restaurant.matchingDishes
                        ? `${restaurant.matchingDishes.length} matching dishes`
                        : 'Explore the restaurant menu'}
                    </p>

                    <button
                      onClick={() => openMenu(restaurant)}
                      disabled={loading}
                    >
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
              <p>Tell your Genie what you want to eat.</p>
            </div>
          )}

          {selectedRestaurant && (
            <div className="menu-section">
              <div className="section-heading">
                <h2>{selectedRestaurant.name} Menu</h2>
                <button onClick={() => setSelectedRestaurant(null)}>
                  Close ✕
                </button>
              </div>

              {menu.length > 0 ? (
                <div className="menu-grid">
                  {menu.map((dish, index) => (
                    <article
                      className="dish-card"
                      key={dish.id || index}
                    >
                      <img
                        src={foodImage(dish.name, dish.id, index)}
                        alt={dish.name}
                        onError={e => {
                          e.currentTarget.onerror = null
                          e.currentTarget.src = foodPhotos.food[0]
                        }}
                      />

                      <div>
                        <h3>{dish.name}</h3>
                        <b>₹{dish.price}</b>

                        <p>
                          {dish.veg_type} · {dish.prep_minutes} min prep
                        </p>

                        <button
                          onClick={() => addToCart(dish)}
                          disabled={loading}
                        >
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
                    src={foodImage(
                      item.name || item.dish_name,
                      item.dish_id || item.id,
                      index
                    )}
                    alt={item.name || item.dish_name || 'Food'}
                    onError={e => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = foodPhotos.food[0]
                    }}
                  />

                  <div>
                    <b>{item.name || item.dish_name}</b>
                    <p>
                      ₹{item.price || item.unit_price} × {item.quantity}
                    </p>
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

          <p><b>Cart total: ₹{cartTotal}</b></p>

          <button className="browse-button" onClick={() => viewCart()}>
            Refresh Cart ↻
          </button>

          {cartItems.length > 0 && (
            <button
              className="browse-button"
              onClick={previewOrder}
              disabled={loading}
            >
              Preview Order →
            </button>
          )}

          {orderPreview && (
            <div className="order-preview" id="orders">
              <h3>Review Your Order</h3>

              <p>
                Total: ₹
                {orderPreview.total ||
                  orderPreview.order?.total ||
                  cartTotal}
              </p>

              <p>Please check your order before confirming.</p>

              <button
                className="browse-button"
                onClick={placeOrder}
                disabled={loading}
              >
                Confirm & Place Order
              </button>

              <button
                className="browse-button"
                onClick={() => {
                  setOrderPreview(null)
                  setConfirmationId('')
                  setMessage(
                    'Order preview cancelled. Your cart is unchanged.'
                  )
                }}
              >
                Cancel Preview
              </button>
            </div>
          )}

          {orderResult && (
            <div className="order-preview" id="orders">
              <h3>🎉 Order Placed!</h3>
              <p>
                Order ID: {orderResult.orderId || orderResult.order?.id}
              </p>
              <p>Status: {orderResult.status || 'PLACED'}</p>
            </div>
          )}

          <p className="secure-note">
            🛡 Secure & Safe Ordering
          </p>
        </aside>
      </main>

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
