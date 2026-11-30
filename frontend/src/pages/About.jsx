import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import "./About.css";


const About = () => {
  return (
    <>
      <HomeNavbar />

        <div className="header1">
      <h1>About Us:</h1>
      <p>Learn more about MediStore and our commitment to your health.</p>
   </div>
   <div className="head">
      <img src="./1.jpg" alt="MediStore"/>
      <div className="head-text">
         <h1>Our Story:</h1>
         <p>
            <strong>MediStore</strong> has been providing trusted healthcare products and services since 2010.We
            are committed to offering genuine medicines, healthcare items,and personalized support to our
            customers.<br/><br/>
            Our mission is to make quality healthcare accessible, affordable, and reliable for every individual and
            familyin our community.
         </p>
         <div className="stats">
            <div>
               <h2>15+</h2>
               <p>Years Experience</p>
            </div>
            <div>
               <h2>10K+</h2>
               <p>Happy Customers</p>
            </div>
            <div>
               <h2>100%</h2>
               <p>Trusted Quality</p>
            </div>
         </div>
      </div>
   </div>
   <div className="Choose">
      <h2>Why Choose MediStore</h2>
      <div className="Choose-box">
         <div className="Choose-item">
            <i className="fa-solid fa-truck-medical"></i>
            <h3>Fast Delivery</h3>
            <p>Get your medicines delivered quickly and safely to your home.</p>
         </div>
         <div className="Choose-item">
            <i className="fa-solid  fa-shield-halved"></i>
            <h3>Secure Payments</h3>
            <p>We ensure your payment and personal data are fully protected.</p>
         </div>
         <div className="Choose-item">
            <i className="fa-solid fa-headset"></i>
            <h3>24/7 Support</h3>
            <p>Our support team is availble anytime to assist you.</p>
         </div>
      </div>
   </div>
   <div className="review">

      <h1>What Our Customer Say</h1>

      <div className="review-box">
         <img src="./R1.jpg"/>
         <h3>Rohit Patil</h3>
         <p>"Excellenet service and genuine medicines.I always buy from MediStore!".</p>
      </div>
      <div className="review-box">
         <img src="./R2.jpg"/>
         <h3>Pooja Deshmukh</h3>
         <p>"The home delivery is so quick and convenient.Highly recommanded!".</p>
      </div>
      <div className="review-box">
         <img src="./R3.jpg"/>
         <h3>Ajay Kale</h3>
         <p>"Affordable prices and great customer service.Trusted for years"</p>
      </div>
   </div>
      <Footer />
    </>
  );
};

export default About;