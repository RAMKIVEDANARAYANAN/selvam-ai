from app import config, db, sarvam, translate
from app.features.ask import language_of


def test_a_translation_that_changes_a_figure_is_not_used(monkeypatch):
    monkeypatch.setattr(sarvam, "translate", lambda *a: "₹11,000 का भुगतान")
    assert translate.one("Pay ₹11,200", "hi") is None
    monkeypatch.setattr(sarvam, "translate", lambda *a: "₹11200 का भुगतान")
    assert translate.one("Pay ₹11,200", "hi") == "₹11200 का भुगतान"


def test_translations_are_remembered(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DB_PATH", str(tmp_path / "t.db"))
    db.init()
    monkeypatch.setattr(sarvam, "translate", lambda *a: "घर")
    assert translate.many(["Home"], "hi") == {"Home": "घर"}
    assert translate.cached(["Home", "Tax"], "hi") == {"Home": "घर"}


def test_typed_script_decides_the_reply_language():
    assert language_of("அடுத்து என்ன கட்டணும்?", "en") == "ta"
    assert language_of("अगला बिल कौन सा है?", "en") == "hi"
    assert language_of("पुढचे बिल कोणते?", "mr") == "mr"
    assert language_of("What is due?", "te") == "te"
    assert language_of("What is due?", "en") == "en"


def test_other_languages_are_asked_in_english(monkeypatch):
    from app.features.ask import in_english
    monkeypatch.setattr(sarvam, "to_english", lambda text, code: f"{code}: what is due")
    assert in_english("इस हफ्ते क्या भरना है?", "hi") == "hi-IN: what is due"
    assert in_english("இந்த வாரம் என்ன?", "ta") == "இந்த வாரம் என்ன?"
    assert in_english("what is due", "hi") == "what is due"
