import "./Services.css";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";

const Services = () => {
    return (
        <>
            <HomeNavbar />

            <div className="header2">
                <h1>MediStore</h1>
                <p>Your Trusted Health Partner</p>
            </div>
            <section className="hero">
                <div className="hero-text">
                    <h1>Expert Healthcare Services</h1>
                    <p>We provide genuine medicines, medical equiments, & health products to care you & your family</p>
                </div>
                <div className="hero-img"><img src="./2966327.png" alt="img" /></div>
            </section>
            <section className="head2">
                <div className="service">
                    <h1><strong>Our Services:</strong></h1>
                    <p><strong>MediStore, we provide a wide range of healthcare products & services for your
                        well-being.</strong></p>
                </div>
                <div className="box3">
                    <h1>🩺</h1>
                    <h2><strong> Sale of Prescription & OTC Medicines:</strong></h2>
                    <p>We provide all types of prescription and over-the-counter medicines from trusted pharmaceutical companies.
                    </p>
                </div>
                <div className="box3">
                    <h1>💊</h1>
                    <h2><strong>Health & Wellness Products:</strong></h2>
                    <p>We stock supplements, vitamins, protein powders, and other healthcare essentials for your daily routine.</p>
                </div>
                <div className="box3">
                    <h1>🏠</h1>
                    <h2><strong>Home Delivery of Medicines:</strong></h2>
                    <p>Get your medicines delivered safely to your doorstep within hours at no extra cost.</p>
                </div>
                <div className="box3">
                    <h1>🧾</h1>
                    <h2><strong>Doctor Consultation Support:</strong></h2>
                    <p>Our pharmacists help you understand your prescription and ensure safe dosage and usage.</p>
                </div>
                <div className="box3">
                    <h1>🧪</h1>
                    <h2><strong>Lab Test Booking Assistance:</strong></h2>
                    <p>We offer online booking for basic health tests through partnered diagnostic labs.</p>
                </div>
                <div className="box3">
                    <h1>📞</h1>
                    <h2><strong>24/7 Support:</strong></h2>
                    <p>Call or message us anytime for emergency medicine delivery or health advice.</p>
                </div>
            </section>
            <Footer />
        </>
    );
};

export default Services;
