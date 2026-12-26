import pytest

from app import logs, resilience


class Busy(Exception):
    status_code = 503


class BadRequest(Exception):
    status_code = 400


def failing(error, calls):
    def fn():
        calls.append(1)
        raise error
    return fn


def test_temporary_errors_are_retried_then_the_breaker_opens():
    resilience.reset()
    calls = []
    for _ in range(resilience.FAILURES_TO_OPEN):
        with pytest.raises(Busy):
            resilience.call("chat", failing(Busy(), calls), sleep=lambda s: None)
    assert len(calls) == 9
    with pytest.raises(resilience.Unavailable):
        resilience.call("chat", failing(Busy(), calls), sleep=lambda s: None)
    assert len(calls) == 9
    resilience.reset()


def test_a_bad_request_is_not_retried():
    resilience.reset()
    calls = []
    with pytest.raises(BadRequest):
        resilience.call("chat", failing(BadRequest(), calls), sleep=lambda s: None)
    assert len(calls) == 1 and resilience.breakers["chat"].state == "closed"


def test_personal_details_are_masked_but_amounts_are_kept():
    text = logs.mask("PAN ABCDE1234F phone 9876543210 mail a.b@x.com key sk_abcdefghij123 amount ₹100000")
    assert "ABCDE1234F" not in text and "9876543210" not in text and "a.b@x.com" not in text
    assert "sk_abcdefghij123" not in text and "₹100000" in text
