from app.features.ask import clean, reply_language


def test_record_ids_are_removed_with_their_lead_in_words():
    assert clean("The saving is ₹1,200 from S2.") == "The saving is ₹1,200."
    assert clean("Pay in full according to S3.") == "Pay in full."
    assert clean("Electricity (B1) is due.") == "Electricity is due."


def test_reply_language_follows_the_question():
    assert reply_language("What is due?") == "English only"
    assert reply_language("Current bill evlo?").startswith("Tanglish")
    assert reply_language("எவ்வளவு?").startswith("Tamil")


def test_an_id_used_as_a_noun_is_replaced_by_its_name():
    cards = {"S2": {"title": "Yearly premium"}}
    assert clean("The verified saving is S2, about insurance.", cards) == "The verified saving is Yearly premium, about insurance."
    assert clean("RECORDS do not show your salary.") == "your records do not show your salary."
