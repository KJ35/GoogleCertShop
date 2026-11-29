// Import the controllers for the home and shoes pages.
import HomePage from "./home-page.js";
import ShoesPage from "./shoes-page.js";
import SearchPage from "./search-page.js";
import NewArrivalsPage from "./new-arrivals-page.js";

// Each controller checks for its page markup before attaching event handlers.
HomePage.initialize();
ShoesPage.initialize();
SearchPage.initialize();
NewArrivalsPage.initialize();
